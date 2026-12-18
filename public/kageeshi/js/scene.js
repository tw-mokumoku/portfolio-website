// Layered parallax night background: sky, moon, far mountains, mid trees/pagoda, near grass,
// stone lanterns with flickering light, mist and fireflies. Static layers are pre-rendered.

const Scene = {
  cv: null, ctx: null, w: 0, h: 0, layers: null, mode: 'garden', props: true, px: 0, py: 0, tx: 0, ty: 0, mix: 0,
  PALETTE: {
    garden: { top: '#070a1f', mid: '#1d1f4d', low: '#5a3a6b', horizon: '#c9706a', moon: '#fff4d6' },
    battle: { top: '#0b0612', mid: '#2a0f2e', low: '#6b1f3a', horizon: '#ff6a3d', moon: '#ffd0b0' },
  },
  init(cv) {
    this.cv = cv; this.ctx = cv.getContext('2d');
    addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => { this.tx = (e.clientX / innerWidth - 0.5); this.ty = (e.clientY / innerHeight - 0.5); });
    this.resize();
  },
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth; this.h = innerHeight;
    this.cv.width = this.w * dpr; this.cv.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dpr = dpr;
    this.layers = { far: this.ridge(0.52, 0.12, '#141335', 11, true), mid: this.trees(), near: this.ground() };
  },
  layerCanvas() {
    const c = document.createElement('canvas'), pad = 80;
    c.width = (this.w + pad * 2) * this.dpr; c.height = this.h * this.dpr;
    const x = c.getContext('2d'); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.translate(pad, 0);
    return [c, x];
  },
  ridge(base, amp, col, seed, snowcaps) {
    const [c, x] = this.layerCanvas(), r = U.seeded(seed), W = this.w + 160, H = this.h;
    const f = [r() * 6, r() * 6, r() * 6];
    const yAt = (px) => H * base - (Math.sin(px * 0.004 + f[0]) * 0.5 + Math.sin(px * 0.011 + f[1]) * 0.3 + Math.sin(px * 0.027 + f[2]) * 0.2 + 0.5) * H * amp;
    x.fillStyle = col; x.beginPath(); x.moveTo(-80, H);
    for (let px = -80; px <= W; px += 6) x.lineTo(px, yAt(px));
    x.lineTo(W, H); x.closePath(); x.fill();
    // moonlit rim on ridgeline
    x.strokeStyle = 'rgba(160,170,255,0.18)'; x.lineWidth = 1.5; x.beginPath();
    for (let px = -80; px <= W; px += 6) px === -80 ? x.moveTo(px, yAt(px)) : x.lineTo(px, yAt(px));
    x.stroke();
    return c;
  },
  trees() {
    const [c, x] = this.layerCanvas(), r = U.seeded(77), W = this.w + 160, H = this.h, gy = H * 0.66;
    x.fillStyle = '#0c0b22';
    x.beginPath(); x.moveTo(-80, H);
    for (let px = -80; px <= W; px += 8) x.lineTo(px, gy - Math.sin(px * 0.006) * 14 - Math.sin(px * 0.017) * 6);
    x.lineTo(W, H); x.closePath(); x.fill();
    // pines
    for (let px = -60; px < W; px += 26 + r() * 50) {
      const h = 50 + r() * 90, base = gy - Math.sin(px * 0.006) * 14 + 4;
      x.fillRect(px - 2, base - h * 0.3, 4, h * 0.3);
      for (let i = 0; i < 4; i++) {
        const ty = base - h * 0.25 - i * h * 0.2, w = (h * 0.32) * (1 - i * 0.2);
        x.beginPath(); x.moveTo(px - w, ty); x.lineTo(px, ty - h * 0.3); x.lineTo(px + w, ty); x.closePath(); x.fill();
      }
    }
    // a small pagoda silhouette
    const pxp = W * 0.72, pb = gy - 6;
    for (let i = 0; i < 4; i++) {
      const w = 46 - i * 9, y = pb - i * 26;
      x.fillRect(pxp - w * 0.45, y - 18, w * 0.9, 18);
      x.beginPath(); x.moveTo(pxp - w - 8, y - 16); x.quadraticCurveTo(pxp, y - 30, pxp + w + 8, y - 16); x.lineTo(pxp + w * 0.6, y - 24); x.lineTo(pxp - w * 0.6, y - 24); x.closePath(); x.fill();
    }
    x.fillRect(pxp - 1.5, pb - 140, 3, 36);
    // warm windows
    x.fillStyle = 'rgba(255,170,90,0.55)';
    for (let i = 0; i < 3; i++) x.fillRect(pxp - 4, pb - 14 - i * 26, 8, 6);
    return c;
  },
  ground() {
    const [c, x] = this.layerCanvas(), r = U.seeded(5), W = this.w + 160, H = this.h, gy = H * 0.8;
    const g = x.createLinearGradient(0, gy - 20, 0, H);
    g.addColorStop(0, '#07060f'); g.addColorStop(1, '#020205');
    x.fillStyle = g; x.beginPath(); x.moveTo(-80, H);
    for (let px = -80; px <= W; px += 10) x.lineTo(px, gy - Math.sin(px * 0.01) * 6);
    x.lineTo(W, H); x.closePath(); x.fill();
    x.strokeStyle = '#07060f'; x.lineCap = 'round';
    for (let px = -80; px < W; px += 3 + r() * 5) {
      const h = 6 + r() * 18, b = gy - Math.sin(px * 0.01) * 6 + 2;
      x.lineWidth = 1 + r() * 1.5; x.beginPath(); x.moveTo(px, b); x.quadraticCurveTo(px + 2, b - h * 0.6, px + (r() - 0.5) * 10, b - h); x.stroke();
    }
    return c;
  },
  lanternsX() { return [0.08, 0.3, 0.62, 0.9].map((f) => f * this.w); },

  draw(t) {
    const x = this.ctx, w = this.w, h = this.h;
    this.px += (this.tx - this.px) * 0.04; this.py += (this.ty - this.py) * 0.04;
    this.mix += ((this.mode === 'battle' ? 1 : 0) - this.mix) * 0.05;
    const P = this.blend(this.PALETTE.garden, this.PALETTE.battle, this.mix);
    const pg = this.page && IMG[this.page];
    if (pg) this.drawPage(x, t, w, h, pg);
    else if (IMG['bg-sky'] && IMG['bg-mid'] && IMG['bg-near']) this.drawImages(x, t, w, h, P);
    else {
      const sky = x.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, P.top); sky.addColorStop(0.45, P.mid); sky.addColorStop(0.68, P.low); sky.addColorStop(0.8, P.horizon);
      x.fillStyle = sky; x.fillRect(0, 0, w, h);
      // stars
      const r = U.seeded(42);
      for (let i = 0; i < 110; i++) {
        const sx = r() * w, sy = r() * h * 0.5, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + r()) + i));
        x.fillStyle = `rgba(255,255,255,${tw * (0.25 + r() * 0.5)})`; x.fillRect(sx - this.px * 4, sy, 1.4, 1.4);
      }
      // moon + halo
      const mx = w * 0.78 - this.px * 8, my = h * 0.18 - this.py * 4, mr = Math.min(w, h) * 0.06;
      const halo = x.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5);
      halo.addColorStop(0, 'rgba(255,240,210,0.28)'); halo.addColorStop(1, 'rgba(255,240,210,0)');
      x.fillStyle = halo; x.beginPath(); x.arc(mx, my, mr * 5, 0, Math.PI * 2); x.fill();
      x.fillStyle = P.moon; x.beginPath(); x.arc(mx, my, mr, 0, Math.PI * 2); x.fill();
      // drifting clouds
      x.fillStyle = 'rgba(20,14,40,0.45)';
      for (let i = 0; i < 4; i++) {
        const cx = ((t * 6 * (1 + i * 0.3) + i * 400) % (w + 400)) - 200, cy = h * (0.12 + i * 0.07);
        x.beginPath(); x.ellipse(cx, cy, 160, 14, 0, 0, Math.PI * 2); x.fill();
      }
      const L = this.layers, dpr = this.dpr;
      const lay = (c, f) => x.drawImage(c, 0, 0, c.width, c.height, -80 - this.px * f, -this.py * f * 0.3, c.width / dpr, c.height / dpr);
      lay(L.far, 10);
      // mist between far and mid
      const mist = x.createLinearGradient(0, h * 0.5, 0, h * 0.72);
      mist.addColorStop(0, 'rgba(120,110,190,0)'); mist.addColorStop(1, `rgba(120,110,190,${0.12 + 0.04 * Math.sin(t * 0.4)})`);
      x.fillStyle = mist; x.fillRect(0, h * 0.5, w, h * 0.22);
      lay(L.mid, 22);
      lay(L.near, 40);
    }
    // stone lanterns with flickering warm light
    for (const lx0 of this.props ? this.lanternsX() : []) {
      const lx = lx0 - this.px * 40, ly = h * 0.8 - Math.sin((lx0 + 80) * 0.01) * 6;
      const fl = 0.85 + 0.15 * Math.sin(t * 9 + lx0) * Math.sin(t * 5.3 + lx0 * 2);
      const gl = x.createRadialGradient(lx, ly - 34, 0, lx, ly - 34, 90);
      gl.addColorStop(0, `rgba(255,170,80,${0.35 * fl})`); gl.addColorStop(1, 'rgba(255,170,80,0)');
      x.fillStyle = gl; x.beginPath(); x.arc(lx, ly - 34, 90, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#05040a';
      x.fillRect(lx - 4, ly - 26, 8, 26); x.fillRect(lx - 12, ly - 4, 24, 5);
      x.beginPath(); x.moveTo(lx - 16, ly - 44); x.lineTo(lx, ly - 54); x.lineTo(lx + 16, ly - 44); x.closePath(); x.fill();
      x.fillRect(lx - 10, ly - 44, 20, 16);
      x.fillStyle = `rgba(255,190,110,${fl})`; x.fillRect(lx - 5, ly - 40, 10, 8);
    }
    // fireflies
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const fx = (Math.sin(t * 0.13 * (1 + (i % 5) * 0.2) + i * 12.7) * 0.5 + 0.5) * w - this.px * 30;
      const fy = h * 0.55 + (Math.sin(t * 0.21 + i * 3.3) * 0.5 + 0.5) * h * 0.4;
      const a = Math.max(0, Math.sin(t * 1.3 + i * 5.1));
      const col = this.mix > 0.5 ? '255,120,90' : '200,255,140';
      const g = x.createRadialGradient(fx, fy, 0, fx, fy, 7);
      g.addColorStop(0, `rgba(${col},${a * 0.9})`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.beginPath(); x.arc(fx, fy, 7, 0, Math.PI * 2); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  },
  // Illustrated layers: sky (cover) → mist → mid forest band → ground → near grass band. Battle mode tints red.
  drawImages(x, t, w, h, P) {
    const sky = IMG['bg-sky'], sc = Math.max((w + 60) / sky.width, (h * 0.86) / sky.height);
    x.drawImage(sky, (w - sky.width * sc) / 2 - this.px * 10, h * 0.86 - sky.height * sc - this.py * 4, sky.width * sc, sky.height * sc);
    // twinkles over the painted stars
    const r = U.seeded(42);
    for (let i = 0; i < 40; i++) {
      const sx = r() * w, sy = r() * h * 0.4, tw = Math.max(0, Math.sin(t * (0.6 + r()) + i * 3));
      x.fillStyle = `rgba(255,255,255,${tw * 0.7})`; x.fillRect(sx - this.px * 10, sy, 1.6, 1.6);
    }
    // shooting star every ~9s
    const ph = (t % 9) / 9, sr = U.seeded(Math.floor(t / 9) + 7);
    if (ph < 0.09) {
      const p = ph / 0.09, sx0 = w * (0.2 + sr() * 0.6), sy0 = h * (0.05 + sr() * 0.15), L = 160;
      const hx = sx0 + p * 260, hy = sy0 + p * 110, g = x.createLinearGradient(hx, hy, hx - L, hy - L * 0.42);
      g.addColorStop(0, `rgba(255,255,255,${1 - p})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - L, hy - L * 0.42); x.stroke();
    }
    // sky lanterns drifting up
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
      const cycle = h * 0.8, yy = h * 0.72 - ((t * (6 + (i % 3) * 2) + i * 157) % cycle), xx = ((i * 0.137 + 0.06) % 1) * w + Math.sin(t * 0.3 + i) * 20 - this.px * 16;
      const fade = Math.min(1, (h * 0.72 - yy) / 60) * Math.min(1, yy / (h * 0.25)), sz = 4 + (i % 3) * 1.5;
      if (fade <= 0) continue;
      const g = x.createRadialGradient(xx, yy, 0, xx, yy, sz * 5); g.addColorStop(0, `rgba(255,170,80,${0.35 * fade})`); g.addColorStop(1, 'rgba(255,170,80,0)');
      x.fillStyle = g; x.beginPath(); x.arc(xx, yy, sz * 5, 0, Math.PI * 2); x.fill();
      x.fillStyle = `rgba(255,214,150,${0.95 * fade})`; x.beginPath(); x.roundRect(xx - sz * 0.6, yy - sz, sz * 1.2, sz * 1.7, sz * 0.4); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
    const mist = x.createLinearGradient(0, h * 0.45, 0, h * 0.72);
    mist.addColorStop(0, 'rgba(140,130,210,0)'); mist.addColorStop(1, `rgba(140,130,210,${0.1 + 0.04 * Math.sin(t * 0.4)})`);
    x.fillStyle = mist; x.fillRect(0, h * 0.45, w, h * 0.27);
    if (this.mode === 'hub') return;   // the hub draws its own horizon and ground
    const band = (im, top, bandH, bottomY, f) => {
      const s = bandH / (im.height * (1 - top)), dw = im.width * s, dh = im.height * s, y0 = bottomY - dh;
      for (let ox = -((this.px * f) % dw) - dw; ox < w + dw; ox += dw) x.drawImage(im, ox - 80, y0, dw, dh);
    };
    band(IMG['bg-mid'], 0.49, h * 0.32, h * 0.795, 22);
    // moonlit courtyard ground where the shadows stand
    const gnd = x.createLinearGradient(0, h * 0.78, 0, h);
    gnd.addColorStop(0, 'rgb(3,20,44)'); gnd.addColorStop(0.08, 'rgb(28,40,78)'); gnd.addColorStop(0.55, 'rgb(16,22,44)'); gnd.addColorStop(1, 'rgb(8,10,18)');
    x.fillStyle = gnd; x.fillRect(0, h * 0.785, w, h * 0.215);
    const moonPool = x.createRadialGradient(w * 0.5, h * 0.86, 0, w * 0.5, h * 0.86, w * 0.5);
    moonPool.addColorStop(0, 'rgba(150,160,230,0.16)'); moonPool.addColorStop(1, 'rgba(150,160,230,0)');
    x.fillStyle = moonPool; x.fillRect(0, h * 0.785, w, h * 0.215);
    band(IMG['bg-near'], 0.65, h * 0.12, h + 2, 40);
    // drifting petals
    for (let i = 0; i < 16; i++) {
      const px = ((i * 97.3 + t * (18 + i % 5 * 4)) % (w + 120)) - 60, py = ((i * 61.7 + t * (14 + i % 4 * 3)) % (h + 60)) - 30 + Math.sin(t * 1.5 + i) * 12;
      x.save(); x.translate(px, py); x.rotate(t * (1 + i % 3) + i); x.fillStyle = `rgba(255,${180 + i % 3 * 15},${205 + i % 2 * 20},0.75)`;
      x.beginPath(); x.ellipse(0, 0, 4.2, 2.4, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
    if (this.mix > 0.01) {
      x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(255,120,120,${this.mix * 0.9})`; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(120,10,40,${this.mix * 0.18})`; x.fillRect(0, 0, w, h);
    }
  },
  // A painted page background (cover-fit, gentle parallax) with dark bands so header and panels read well.
  drawPage(x, t, w, h, im) {
    const sc = Math.max((w + 40) / im.width, (h + 30) / im.height) * 1.02, dw = im.width * sc, dh = im.height * sc;
    x.drawImage(im, (w - dw) / 2 - this.px * 14, (h - dh) / 2 - this.py * 8, dw, dh);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(6,4,16,0.78)'); g.addColorStop(0.2, 'rgba(6,4,16,0.25)'); g.addColorStop(0.7, 'rgba(6,4,16,0.2)'); g.addColorStop(1, 'rgba(6,4,16,0.7)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
    if (this.mix > 0.01) { x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(255,150,150,${this.mix * 0.5})`; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
  },
  blend(a, b, m) {
    const o = {};
    for (const k in a) {
      const A = parseInt(a[k].slice(1), 16), B = parseInt(b[k].slice(1), 16);
      const ch = (s) => Math.round(U.lerp((A >> s) & 255, (B >> s) & 255, m));
      o[k] = `rgb(${ch(16)},${ch(8)},${ch(0)})`;
    }
    return o;
  },
};
