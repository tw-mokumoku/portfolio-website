// Interactive stage drawn over the background: lantern garden, roaming shadows (inn), fusion altar,
// boss journey map, fortune shrine and the battle. Objects register tap regions each frame.

const World = {
  cv: null, ctx: null, w: 0, h: 0, hits: [], hoverId: null, roam: {}, fx: [], pull: null, jumps: [], pour: null,

  init(cv) {
    this.cv = cv; this.ctx = cv.getContext('2d');
    addEventListener('resize', () => this.resize()); this.resize();
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false }; });
    cv.addEventListener('pointermove', (e) => {
      this.mx = e.clientX; this.my = e.clientY;
      if (down && UI.tab === 'garden') {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (!down.moved && Math.hypot(dx, dy) > 10) down.moved = true;
        if (down.moved) { this.cam.x = down.cx + dx; this.cam.y = down.cy + dy; this.clampCam(); }
      }
      const hit = this.find(e.clientX, e.clientY); this.hoverId = hit ? hit.id : null; cv.style.cursor = down && down.moved ? 'grabbing' : hit ? 'pointer' : UI.tab === 'garden' ? 'grab' : 'default';
    });
    cv.addEventListener('pointerup', (e) => {
      const d = down; down = null;
      if (!d || d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
      const hit = this.find(e.clientX, e.clientY); if (hit) hit.cb(e.clientX, e.clientY);
    });
    cv.addEventListener('pointercancel', () => { down = null; });
    cv.addEventListener('wheel', (e) => { if (UI.tab !== 'garden') return; e.preventDefault(); this.cam.z = U.clamp(this.cam.z * (e.deltaY < 0 ? 1.1 : 0.91), 0.8, 2.2); this.clampCam(); }, { passive: false });
  },
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth; this.h = innerHeight; this.dpr = dpr;
    this.cv.width = this.w * dpr; this.cv.height = this.h * dpr;
  },
  find(x, y) { for (let i = this.hits.length - 1; i >= 0; i--) { const r = this.hits[i]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r; } return null; },
  hit(id, x, y, w, h, cb) { this.hits.push({ id, x, y, w, h, cb }); },
  label(text, x, y, size = 14, color = '#fff', align = 'center', weight = '600') {
    const c = this.ctx;
    c.font = size < 17 ? `700 ${size}px 'Hiragino Sans','Noto Sans JP',system-ui,sans-serif` : `${weight} ${size}px 'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.strokeText(text, x, y);
    c.fillStyle = color; c.fillText(text, x, y);
  },
  glowPool(x, y, rx, col, a) {
    const c = this.ctx, g = c.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, Art.alpha(col, a)); g.addColorStop(1, Art.alpha(col, 0));
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx, rx * 0.32, 0, 0, Math.PI * 2); c.fill();
  },

  frame(t, dt) {
    const c = this.ctx, dpr = this.dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
    this.hits = [];
    const tab = UI.tab;
    if (tab === 'garden') this.garden(t, dt);
    else if (tab === 'fuse') this.altar(t, dt);
    else if (tab === 'boss') { if (G.S.battle) UI.drawBattle(c, this.w, this.h, t, dt); else this.journey(t); }
    else if (tab === 'draw') this.shrine(t, dt);
    this.drawFx(dt);
  },

  // ---------------- 灯籠の庭: isometric hub ----------------
  // The estate is a diamond grid (GARDEN.cols × rows) in the middle of a small night town; the town's
  // buildings stand around it and open their pages. g.pt(x, y) maps a (fractional) grid point to the screen.
  cam: { x: 0, y: 0, z: 1 },
  HUB_B: [
    { id: 'gate', tab: 'boss', name: '旅立ちの門', img: 'b-gate', x: -2.7, y: -2.7, w: 4.6 },
    { id: 'inn', tab: 'inn', name: '影の宿', img: 'b-inn', x: -3.9, y: 2.5, w: 6 },
    { id: 'shop', tab: 'shop', name: '灯芯屋', img: 'b-shop', x: -3.5, y: 7.7, w: 4.8 },
    { id: 'shrine', tab: 'draw', name: '福招きの社', img: 'b-shrine', x: 2.5, y: -3.9, w: 4.8 },
    { id: 'altar', tab: 'fuse', name: '合成の祭壇', img: 'b-altar', x: 7.7, y: -3.5, w: 4.4 },
  ],
  HUB_ENV: [
    { img: 'env-trees', x: -6.6, y: -1.2, w: 4.2 }, { img: 'env-trees', x: -1.2, y: -6.6, w: 4.2 },
    { img: 'env-sakura', x: 12.9, y: 3.6, w: 4.4 }, { img: 'env-sakura', x: 3.6, y: 12.9, w: 4.4 },
    { img: 'env-trees', x: -5.2, y: 11.2, w: 3.6 }, { img: 'env-trees', x: 11.2, y: -5.2, w: 3.6 },
    { img: 'g-stonelantern', x: -1.6, y: 5.2, w: 1.2, glow: 1 }, { img: 'g-stonelantern', x: 5.2, y: -1.6, w: 1.2, glow: 1 },
    { img: 'g-stonelantern', x: 11.5, y: 11.5, w: 1.2, glow: 1 }, { img: 'g-stonelantern', x: -1.6, y: 11.5, w: 1.2, glow: 1 }, { img: 'g-stonelantern', x: 11.5, y: -1.6, w: 1.2, glow: 1 },
    { img: 'g-bamboo', x: -1.7, y: 9.6, w: 1.4 }, { img: 'g-bamboo', x: 9.6, y: -1.7, w: 1.4 }, { img: 'g-flowers', x: 8.6, y: 11.6, w: 1.6 }, { img: 'g-flowers', x: 11.6, y: 8.6, w: 1.6 },
  ],
  DOORS: [0, 2.9, 8.2, 35.8, 41],   // walkway positions (ringPt) in front of gate, shrine, altar, shop, inn
  isoGeo() {
    const { cols, rows } = GARDEN, small = this.w < 700, top = small ? 66 : 72, bottom = small ? 120 : 96, avail = this.h - top - bottom;
    const hw0 = small ? Math.min((this.w - 12) / 17, avail / 18.5) : Math.min(avail / 18.5, this.w / 30);
    const hw = hw0 * this.cam.z, hh = hw / 2, ox = this.w / 2 + this.cam.x, oy = top + avail / 2 - 3 * hh + this.cam.y;
    const pt = (x, y) => [ox + (x - y) * hw, oy + (x + y) * hh];
    return { cols, rows, hw, hh, ox, oy, cs: hw * 1.15, pt, at: pt };
  },
  clampCam() {
    const g = this.isoGeo(), mx = Math.max(60, 14 * g.hw - this.w / 2 + 40), my = Math.max(50, 18 * g.hh - (this.h - 170) / 2 + 40);
    this.cam.x = U.clamp(this.cam.x, -mx, mx); this.cam.y = U.clamp(this.cam.y, -my, my);
  },
  cellAt(px, py, g) {
    const a = (px - g.ox) / g.hw, b = (py - g.oy) / g.hh, x = Math.floor((a + b) / 2), y = Math.floor((b - a) / 2);
    return x >= 0 && y >= 0 && x < g.cols && y < g.rows ? [x, y] : null;
  },
  diamond(g, x, y, w = 1, h = 1, k = 0) {   // cell outline path, k = inset (cells)
    const c = this.ctx; c.beginPath();
    for (const [px, py] of [[x + k, y + k], [x + w - k, y + k], [x + w - k, y + h - k], [x + k, y + h - k]]) c.lineTo(...g.pt(px, py));
    c.closePath();
  },
  ringPt(s) {
    const n = GARDEN.cols + 1, a = -0.5, b = GARDEN.cols + 0.5; s = ((s % (4 * n)) + 4 * n) % (4 * n);
    return s < n ? [a + s, a] : s < 2 * n ? [b, a + s - n] : s < 3 * n ? [b - (s - 2 * n), b] : [a, b - (s - 3 * n)];
  },
  hubGround(g, t, mode) {
    const c = this.ctx, { hw, hh, ox, oy, cols, rows } = g, w = this.w, h = this.h, gr = IMG['g-ground'], hy = oy - 6.6 * hh;
    // far treeline on the horizon, then the town ground in iso projection
    const mid = IMG['bg-mid'];
    if (mid) { const s = hh * 10 / (mid.height * 0.51), dw = mid.width * s, dh = mid.height * s; for (let x0 = (((ox * 0.5) % dw) + dw) % dw - dw; x0 < w; x0 += dw) c.drawImage(mid, x0, hy + hh * 1.2 - dh, dw, dh); }
    c.save(); c.beginPath(); c.rect(0, hy, w, h - hy); c.clip();
    c.transform(hw, hh, -hw, hh, ox, oy);
    const pat = gr && c.createPattern(gr, 'repeat'); if (pat) pat.setTransform(new DOMMatrix().scaleSelf(2.6 / gr.naturalWidth));
    c.fillStyle = pat || '#1d2a33'; c.fillRect(-60, -60, 140, 140);
    c.fillStyle = 'rgba(10,16,40,0.5)'; c.fillRect(-60, -60, 140, 140);
    c.fillStyle = 'rgba(190,180,225,0.13)'; c.fillRect(-1, -1, cols + 2, rows + 2);                  // stone walkway
    c.fillStyle = 'rgba(6,5,22,0.42)'; c.fillRect(0, 0, cols, rows);                                     // estate, unlit
    c.beginPath(); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (G.cellOpen(x, y)) c.rect(x, y, 1, 1);
    if (pat) { c.fillStyle = pat; c.fill(); }
    const ml = c.createLinearGradient(0, 0, cols, rows); ml.addColorStop(0, 'rgba(160,180,255,0.14)'); ml.addColorStop(1, 'rgba(255,170,90,0.06)');
    c.fillStyle = ml; c.fill();
    const wd = IMG['g-weeds'];
    if (wd) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (G.canOpen(x, y)) { c.globalAlpha = mode === 'expand' ? 0.95 : 0.6; c.drawImage(wd, x + 0.06, y + 0.06, 0.88, 0.88); }
    c.globalAlpha = 1; c.restore();
    // haze toward the horizon + soft vignette
    const fog = c.createLinearGradient(0, hy - 2, 0, hy + hh * 7); fog.addColorStop(0, 'rgba(40,36,90,0.9)'); fog.addColorStop(1, 'rgba(40,36,90,0)');
    c.fillStyle = fog; c.fillRect(0, hy - 2, w, hh * 7 + 2);
    // stepping stones on the walkway
    c.fillStyle = 'rgba(205,200,230,0.22)';
    for (let s = 0; s < 4 * (cols + 1); s += 0.75) { const [px, py] = g.pt(...this.ringPt(s)); c.beginPath(); c.ellipse(px, py, hw * 0.2, hh * 0.2, 0, 0, Math.PI * 2); c.fill(); }
    // raised earth lip along the front edges of the estate
    const L = g.pt(0, rows), B = g.pt(cols, rows), R = g.pt(cols, 0), d = hh * 0.45;
    c.fillStyle = '#1b1426'; c.beginPath(); c.moveTo(...L); c.lineTo(...B); c.lineTo(B[0], B[1] + d); c.lineTo(L[0], L[1] + d); c.fill();
    c.fillStyle = '#120d1c'; c.beginPath(); c.moveTo(...B); c.lineTo(...R); c.lineTo(R[0], R[1] + d); c.lineTo(B[0], B[1] + d); c.fill();
    // grid + land edges
    c.lineWidth = 1;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!G.cellOpen(x, y)) continue;
      this.diamond(g, x, y); c.strokeStyle = 'rgba(255,255,255,0.07)'; c.stroke();
      for (const [nx, ny, a, b] of [[x - 1, y, [x, y], [x, y + 1]], [x, y - 1, [x, y], [x + 1, y]], [x + 1, y, [x + 1, y], [x + 1, y + 1]], [x, y + 1, [x, y + 1], [x + 1, y + 1]]]) {
        if (G.cellOpen(nx, ny)) continue;
        c.strokeStyle = 'rgba(255,214,150,0.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(...g.pt(...a)); c.lineTo(...g.pt(...b)); c.stroke(); c.lineWidth = 1;
      }
    }
  },
  garden(t, dt) {
    const S = G.S, c = this.ctx, g = this.isoGeo(), { hw, hh, cols, rows } = g, mode = UI.gmode, gd = S.garden;
    this.hubGround(g, t, mode);
    const placing = mode && (mode.type === 'place' || mode.type === 'move') ? mode : null;
    const ign = placing && placing.uid && gd.objs.find((o) => o.uid === placing.uid);
    const hc = this.mx != null && this.cellAt(this.mx, this.my, g);
    if (mode === 'expand') {
      const price = plotPrice(G.openedCount());
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!G.canOpen(x, y)) continue;
        const hov = hc && hc[0] === x && hc[1] === y;
        this.diamond(g, x, y, 1, 1, 0.05); c.fillStyle = hov ? 'rgba(255,210,120,0.4)' : 'rgba(255,210,120,0.14)'; c.fill();
        c.setLineDash([5, 4]); c.strokeStyle = '#ffd88a'; c.stroke(); c.setLineDash([]);
        const [px, py] = g.pt(x + 0.5, y + 0.5); this.label(U.fmt(price), px, py, Math.max(11, hw * 0.3), '#ffe2a8', 'center', '700');
      }
    }
    if (placing) {
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!G.cellOpen(x, y)) continue;
        const ok = G.canPlace(placing.id, x, y, ign);
        this.diamond(g, x, y, 1, 1, 0.04); c.fillStyle = ok ? 'rgba(140,255,190,0.2)' : 'rgba(0,0,0,0.28)'; c.fill();
        if (ok) { c.strokeStyle = 'rgba(160,255,200,0.55)'; c.stroke(); }
      }
    }
    if (mode) {
      const l = g.pt(0, rows)[0], r = g.pt(cols, 0)[0], tp = g.pt(0, 0)[1], bt = g.pt(cols, rows)[1];
      this.hit('cells', l, tp, r - l, bt - tp, (px, py) => {
        const cl = this.cellAt(px, py, g); if (!cl) return;
        if (mode === 'expand') { if (G.canOpen(...cl)) UI.buyPlot(...cl); } else if (placing && G.canPlace(placing.id, cl[0], cl[1], ign)) UI.placeAt(...cl);
      });
    }
    const list = [], live = !mode;
    for (const b of this.HUB_B) list.push({ y: g.pt(b.x, b.y)[1], f: () => this.drawBuilding(b, g, t, live) });
    for (const e of this.HUB_ENV) list.push({ y: g.pt(e.x, e.y)[1], f: () => this.drawEnv(e, g, t) });
    for (const o of gd.objs) {
      if (placing && placing.uid === o.uid) continue;
      const d = DECOR[o.id]; list.push({ y: g.pt(o.x + (d.w || 1) / 2, o.y + (d.h || 1) / 2)[1], f: () => this.drawObj(o, g, t, false, live) });
    }
    if (placing && hc && G.canPlace(placing.id, hc[0], hc[1], ign)) list.push({ y: g.pt(hc[0] + 0.5, hc[1] + 0.5)[1], f: () => { c.globalAlpha = 0.65; this.drawObj({ id: placing.id, x: hc[0], y: hc[1] }, g, t, true); c.globalAlpha = 1; } });
    this.gardenWalkers(t, dt, g, list, live);
    this.visitors(t, dt, g, list);
    list.sort((a, b) => a.y - b.y);
    for (const e of list) e.f();
    this.drawJumps(t, dt);
  },
  drawEnv(e, g, t) {
    const c = this.ctx, im = IMG[e.img]; if (!im) return;
    const [x, y] = g.pt(e.x, e.y), sw = e.w * g.hw, sh = sw * im.naturalHeight / im.naturalWidth;
    if (e.glow) this.glowPool(x, y - sh * 0.2, sw * 1.6, '#ffb46a', 0.22 + 0.05 * Math.sin(t * 6 + e.x));
    this.glowPool(x, y, sw * 0.5, '#000000', 0.35);
    c.drawImage(im, x - sw / 2, y - sh * 0.88, sw, sh);
  },
  drawBuilding(b, g, t, live) {
    const c = this.ctx, im = IMG[b.img], [x, y] = g.pt(b.x, b.y), sw = b.w * g.hw, sh = im ? sw * im.naturalHeight / im.naturalWidth : sw;
    const hov = live && this.hoverId === 'H' + b.id, top = y - sh * 0.8;
    if (b.id === 'inn') this.innAt = [x, y - sh * 0.3];
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + b.x);
    this.glowPool(x, y, sw * 0.62, hov ? '#ffd88a' : '#ffb46a', hov ? 0.55 : 0.16 + 0.08 * pulse);
    this.glowPool(x, y, sw * 0.4, '#000000', 0.4);
    if (im) {
      if (hov) { c.save(); c.shadowColor = 'rgba(255,214,140,0.95)'; c.shadowBlur = 26; c.filter = 'brightness(1.18)'; c.drawImage(im, x - sw / 2, top - 4, sw, sh); c.restore(); }
      else c.drawImage(im, x - sw / 2, top, sw, sh);
    }
    // name plate + notice badge
    const fs = Math.max(12, Math.min(16, g.hw * 0.42)), py = y + g.hh * 0.9;
    c.font = `700 ${fs}px 'Hiragino Mincho ProN','Noto Serif JP',serif`; const tw = c.measureText(b.name).width + fs * 1.6;
    const pg = c.createLinearGradient(0, py - fs, 0, py + fs); pg.addColorStop(0, hov ? '#6a3d16' : '#3a2414'); pg.addColorStop(1, '#1c100a');
    c.fillStyle = pg; c.strokeStyle = hov ? '#ffe2a8' : 'rgba(255,210,140,0.7)'; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(x - tw / 2, py - fs * 0.85, tw, fs * 1.7, fs * 0.85); c.fill(); c.stroke();
    c.fillStyle = '#ffe9c4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.name, x, py + 1);
    const bd = UI.badges()[b.tab];
    if (bd) {
      const bx = x + sw * 0.3, by = top + sh * 0.08 + Math.sin(t * 4 + b.x) * 3, r = Math.max(11, fs * 0.85);
      c.fillStyle = '#ff5a4a'; c.shadowColor = '#ff5a4a'; c.shadowBlur = 10; c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#fff'; c.font = `700 ${Math.round(r * 1.1)}px system-ui,sans-serif`; c.fillText(String(bd), bx, by + 1);
    }
    if (live) this.hit('H' + b.id, x - sw * 0.42, top + sh * 0.05, sw * 0.84, sh * 0.95 + g.hh * 1.6, () => UI.go(b.tab, { from: [x, y - sh * 0.3] }));
  },
  // One placed object (also the ghost preview). Lanterns show growth; producers show what is waiting.
  drawObj(o, g, t, ghost, interactive) {
    const c = this.ctx, d = DECOR[o.id], dw = d.w || 1, dh = d.h || 1, cs = g.cs;
    const [cx, fy] = g.pt(o.x + dw / 2, o.y + dh / 2), foot = fy + g.hh * 0.3 * dw;
    const im = IMG[d.img], hov = interactive && this.hoverId === 'O' + o.uid;
    const L = o.id === 'lantern' && !ghost ? G.S.lanterns[o.li] : null;
    const sw = g.hw * 2 * dw * ({ lantern: 0.6, stonelantern: 0.6, bamboo: 0.72, pine: 0.85, torii: 0.95 }[o.id] || 0.9);
    const sh = im ? sw * im.naturalHeight / im.naturalWidth : sw;
    if (L && L.seed) {
      const ready = G.ready(L), sp = species(L.seed), col = ready ? Art.glowOf(sp.color, t) : '#ffb46a';
      const fl = 0.85 + 0.15 * Math.sin(t * 8 + o.li * 3) * Math.sin(t * 5.1 + o.li);
      this.glowPool(cx, foot - cs * 0.1, cs * 1.4, col, 0.45 * fl);
    } else if (o.id === 'lantern' && !ghost) this.glowPool(cx, foot, cs * 0.6, '#6a5a50', 0.12);
    if (o.id === 'stonelantern' || o.id === 'lights' || o.id === 'torii') this.glowPool(cx, foot - cs * 0.2, cs * 1.1, '#ffb46a', 0.2 + 0.04 * Math.sin(t * 6 + o.x));
    c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(cx, foot - g.hh * 0.1, sw * 0.4, g.hh * 0.38 * dw, 0, 0, Math.PI * 2); c.fill();
    if (im) {
      if (o.id === 'lantern' && !ghost && !(L && L.seed)) c.filter = 'brightness(0.55) saturate(0.6)';
      c.drawImage(im, cx - sw / 2, foot - sh - (hov ? 3 : 0), sw, sh);
      c.filter = 'none';
    }
    if (ghost) return;
    const hitR = () => [cx - Math.max(sw, cs) / 2, foot - sh, Math.max(sw, cs), sh + g.hh * 0.4];
    if (L) {
      const pos = { x: cx, y: foot - sh * 0.6, base: foot, lh: cs, lw: sw };
      if (!L.seed) this.label('＋', cx, foot - sh * 0.62, Math.max(14, cs * 0.4), hov ? '#ffe2a8' : 'rgba(255,220,160,0.85)', 'center', '700');
      else if (!G.ready(L)) {
        const prog = 1 - G.remaining(L) / L.growMs;
        Art.drawUnit(c, cx + cs * 0.42, foot - cs * 0.22, cs * 0.5 * (0.55 + 0.45 * prog), { species: L.seed, tier: 0 }, t, { alpha: 0.2 + 0.55 * prog, tint: '#2a1408', noFx: true, slot: 3 });
        this.ring(cx + sw * 0.55, foot - sh * 0.9, Math.max(6, cs * 0.14), prog, '#ffb46a');
        if (cs >= 52 || hov) this.label(U.fmtTime(G.remaining(L)), cx, foot + g.hh * 0.3, Math.max(11, cs * 0.2), '#f2e6ff', 'center', '700');
      } else {
        const sp = species(L.seed), col = Art.glowOf(sp.color, t);
        Art.drawUnit(c, cx + cs * 0.45, foot - cs * 0.2, cs * 0.66, { species: L.seed, tier: 0 }, t, { slot: 3 });
        this.bubble(cx + cs * 0.3, foot - sh - cs * 0.08 + Math.sin(t * 4 + o.li) * 3, cs < 60 ? '！' : '迎える', col);
      }
      if (interactive) this.hit('O' + o.uid, ...hitR(), () => UI.tapLantern(o.li, pos));
      return;
    }
    const n = G.pending(o);
    if (n > 0) {
      const by = foot - sh - cs * 0.12 + Math.sin(t * 3 + o.x) * 3, r = Math.max(13, cs * 0.26);
      c.fillStyle = 'rgba(20,14,30,0.88)'; c.strokeStyle = o.id === 'stall' ? '#ffd166' : '#c6ff7a'; c.lineWidth = 2;
      c.beginPath(); c.arc(cx, by, r, 0, Math.PI * 2); c.fill(); c.stroke();
      const ic = IMG[o.id === 'stall' ? 'cur-coin' : 'item-fire']; if (ic) c.drawImage(ic, cx - r * 0.62, by - r * 0.62, r * 1.24, r * 1.24);
      this.label('×' + (o.id === 'stall' ? n * G.stallYield() : n), cx + r * 0.9, by + r * 0.7, Math.max(11, cs * 0.18), '#fff', 'left', '700');
    }
    if (interactive) this.hit('O' + o.uid, ...hitR(), () => (n > 0 ? UI.collect(o.uid, { x: cx, y: foot - sh }) : UI.decorSheet(o.uid)));
  },
  // Deck shadows stroll between open cells of the garden.
  gardenWalkers(t, dt, g, list, interactive) {
    const S = G.S, deck = S.deck.map((id) => G.unit(id)).filter(Boolean).slice(0, 6);
    const open = []; for (let y = 0; y < g.rows; y++) for (let x = 0; x < g.cols; x++) if (G.cellOpen(x, y) && !G.objAt(x, y)) open.push([x, y]);
    if (!open.length) return;
    const target = () => { const [x, y] = U.pick(open); return [x + U.rand(0.3, 0.7), y + U.rand(0.3, 0.7)]; };
    for (const u of deck) {
      let R = this.roam['G' + u.id];
      if (!R || !G.cellOpen(Math.floor(R.x), Math.floor(R.y))) { const [x, y] = target(); R = this.roam['G' + u.id] = { x, y, tx: x, ty: y, wait: U.rand(0.5, 3), dir: 1 }; }
      if (R.wait > 0) R.wait -= dt;
      else {
        const dx = R.tx - R.x, dy = R.ty - R.y, d = Math.hypot(dx, dy);
        if (d < 0.05) { R.wait = U.rand(1.5, 5); [R.tx, R.ty] = target(); if (Math.random() < 0.25) R.sleepUntil = t + U.rand(3, 6); }
        else { const sp = Math.min(d, 0.9 * dt); R.x += dx / d * sp; R.y += dy / d * sp; if (Math.abs(dx - dy) > 0.01) R.dir = dx - dy > 0 ? 1 : -1; }
      }
      const [px, py] = g.pt(R.x, R.y), size = g.cs * 0.95, moving = R.wait <= 0;
      const jp = R.jumpT ? (t - R.jumpT) / 0.55 : 1, jy = jp < 1 ? -Math.sin(jp * Math.PI) * size * 0.45 : 0;
      const asleep = !moving && R.sleepUntil && t < R.sleepUntil;
      list.push({ y: py, f: () => {
        this.glowPool(px, py - 2, size * 0.42, '#000000', 0.45);
        Art.drawUnit(this.ctx, px, py - size * 0.38 + jy, size, u, t, { flip: R.dir < 0, moving, frame: jp < 1 ? 6 : asleep ? 7 : undefined, expr: jp < 1 ? 'happy' : undefined });
        if (asleep) this.label('z z', px + size * 0.35, py - size * 0.75, 12, '#cfd8ff', 'center', '700');
        if (interactive) this.hit('W' + u.id, px - size / 2, py - size, size, size, () => { R.jumpT = performance.now() / 1000; R.sleepUntil = 0; R.wait = Math.max(R.wait, 1); });
      } });
    }
  },
  // Other shadows from the inn walk the stone path between the buildings, stopping at doors.
  visitors(t, dt, g, list) {
    const S = G.S, vs = S.units.filter((u) => !u.fusing && !S.deck.includes(u.id)).slice(0, 5), P = 4 * (GARDEN.cols + 1);
    vs.forEach((u, i) => {
      let R = this.roam['V' + u.id];
      if (!R) R = this.roam['V' + u.id] = { s: this.DOORS[i % this.DOORS.length] + 1, ts: U.pick(this.DOORS), wait: U.rand(0, 4), dir: 1, x: 0 };
      if (R.wait > 0) R.wait -= dt;
      else {
        let d = R.ts - R.s; if (d > P / 2) d -= P; if (d < -P / 2) d += P;
        if (Math.abs(d) < 0.05) { R.wait = U.rand(2, 6); R.ts = U.pick(this.DOORS); }
        else { const prev = g.pt(...this.ringPt(R.s)); R.s += Math.sign(d) * Math.min(Math.abs(d), 1.1 * dt); const now = g.pt(...this.ringPt(R.s)); if (Math.abs(now[0] - prev[0]) > 0.01) R.dir = now[0] > prev[0] ? 1 : -1; }
      }
      const [px, py] = g.pt(...this.ringPt(R.s)), size = g.cs * 0.85, moving = R.wait <= 0;
      list.push({ y: py, f: () => {
        this.glowPool(px, py - 2, size * 0.4, '#000000', 0.4);
        Art.drawUnit(this.ctx, px, py - size * 0.38, size, u, t, { flip: R.dir < 0, moving });
      } });
    });
  },
  emote(x, y, ch, e) {
    const c = this.ctx, s = Math.min(1, e * 6) * (e > 1.9 ? Math.max(0, 1 - (e - 1.9) * 3.3) : 1);
    if (s <= 0) return;
    c.save(); c.translate(x, y - Math.min(e, 0.3) * 10); c.scale(s, s);
    c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-6, 9); c.lineTo(-10, 17); c.lineTo(0, 11); c.fill();
    c.fillStyle = ch === '❤' ? '#ff4f7a' : ch === '♪' ? '#4f7bff' : ch === '！' ? '#ff8a2a' : '#5a5370';
    c.font = `700 ${ch === 'z z' ? 10 : 15}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 0, 1);
    c.restore();
  },
  ring(x, y, r, p, col) {
    const c = this.ctx;
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.15)'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); c.stroke();
  },
  bubble(x, y, text, col) {
    const c = this.ctx; c.font = `700 13px 'Hiragino Mincho ProN','Noto Serif JP',serif`;
    const w = c.measureText(text).width + 18;
    c.fillStyle = 'rgba(20,14,30,0.85)'; c.strokeStyle = col.startsWith('hsl') ? '#fff' : col; c.lineWidth = 1.5;
    c.beginPath(); c.roundRect(x - w / 2, y - 13, w, 26, 13); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 5, y + 13); c.lineTo(x, y + 20); c.lineTo(x + 5, y + 13); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1);
  },
  // Harvest animation: the shadow hops from the lantern toward the inn (bottom right).
  jumpOut(u, from) { this.jumps.push({ u, x0: from.x, y0: from.base - from.lh * 0.1, t0: performance.now() / 1000 }); },
  drawJumps(t) {
    for (const J of this.jumps) {
      const p = (t - J.t0) / 0.9; if (p >= 1) { J.done = true; continue; }
      const [ix, iy] = this.innAt || [this.w * 0.2, this.h * 0.3], x = U.lerp(J.x0, ix, p), y = U.lerp(J.y0, iy, p) - Math.sin(p * Math.PI) * this.h * 0.25;
      Art.drawUnit(this.ctx, x, y, 70 * (1 - p * 0.5), J.u, t, { pose: 'charge', alpha: 1 - p * 0.6 });
    }
    this.jumps = this.jumps.filter((J) => !J.done);
  },

  // ---------------- 宿: shadows roam freely ----------------
  walkers(units, t, dt, y0, y1, s0, s1, ns) {
    const w = this.w, h = this.h, list = [];
    for (const u of units) {
      let R = this.roam[ns + u.id];
      if (!R) R = this.roam[ns + u.id] = { x: Math.random(), y: Math.random(), tx: Math.random(), ty: Math.random(), wait: Math.random() * 3, dir: 1 };
      if (!u.fusing) {
        if (R.wait > 0) R.wait -= dt;
        else {
          const dx = R.tx - R.x, dy = R.ty - R.y, d = Math.hypot(dx * w, dy * h * 0.4);
          if (d < 4) { R.wait = U.rand(1, 4); R.tx = Math.random(); R.ty = Math.random(); }
          else { const sp = 45 * dt / d; R.x += dx * sp; R.y += dy * sp; R.dir = dx >= 0 ? 1 : -1; }
        }
      }
      list.push({ u, R, py: h * U.lerp(y0, y1, R.y) });
    }
    list.sort((a, b) => a.py - b.py);
    for (const { u, R, py } of list) {
      const depth = (py / h - y0) / Math.max(0.001, y1 - y0), size = U.lerp(s0, s1, depth);
      const px = U.lerp(w * 0.06, w * 0.94, R.x), moving = R.wait <= 0 && !u.fusing;
      const hov = this.hoverId === 'U' + u.id;
      // little lives: random emotes, naps, happy hops when tapped
      if (!R.nextEmote) R.nextEmote = t + U.rand(3, 10);
      if (t > R.nextEmote && !u.fusing) { R.emote = { ch: U.pick(['♪', '❤', '！', '…', 'z z', '♪']), t0: t }; R.nextEmote = t + U.rand(7, 18); if (R.emote.ch === 'z z') R.wait = Math.max(R.wait, 3); }
      const em = R.emote && t - R.emote.t0 < 2.2 ? R.emote : null;
      const jp = R.jumpT ? (t - R.jumpT) / 0.55 : 1;
      const jy = jp < 1 ? -Math.sin(jp * Math.PI) * size * 0.45 : 0;
      const expr = (R.happyUntil && t < R.happyUntil) || (em && (em.ch === '♪' || em.ch === '❤')) ? 'happy' : em && em.ch === 'z z' ? 'blink' : undefined;
      this.glowPool(px, py + size * 0.38, size * 0.55 * (1 + jy / size * 0.6), '#000000', 0.5);
      const framed = !!FR[Assets.unitKey(species(u.species))], asleep = em && em.ch === 'z z' && !moving;
      Art.drawUnit(this.ctx, px, py + jy + (moving && !framed ? -Math.abs(Math.sin(t * 9 + R.x * 50)) * 3 : 0), size * (hov ? 1.08 : 1), u, t,
        { flip: R.dir < 0, expr, moving, frame: jp < 1 ? 6 : asleep ? 7 : undefined });
      if (em) this.emote(px + size * 0.32, py - size * 0.55 + jy, em.ch, t - em.t0);
      if (ns === 'i') {
        if (u.fusing) { this.label('合成中 ' + U.fmtTime(u.fusing.endsAt - G.now()), px, py - size * 0.62, 11, '#d9b8ff', 'center', '500'); }
        else if (hov) this.label(species(u.species).name + ' ・ ' + TIERS[u.tier].name, px, py - size * 0.62, 13, '#fff');
        if (u.charm && IMG['item-charm']) this.ctx.drawImage(IMG['item-charm'], px + size * 0.28, py - size * 0.5, 16, 16);
        if (G.S.deck.includes(u.id)) { this.ctx.fillStyle = '#ffb04a'; this.ctx.beginPath(); this.ctx.arc(px - size * 0.32, py - size * 0.42, 4, 0, Math.PI * 2); this.ctx.fill(); }
        this.hit('U' + u.id, px - size * 0.5, py - size * 0.6, size, size, () => { const now = performance.now() / 1000; R.jumpT = now; R.happyUntil = now + 1.4; R.emote = { ch: '❤', t0: now }; R.wait = Math.max(R.wait, 1.5); setTimeout(() => UI.unitSheet(u.id), 320); });
      }
    }
  },
  inn(t, dt) {
    const S = G.S;
    if (this.w < 700) this.walkers(S.units, t, dt, 0.68, 0.85, 50, 78, 'i'); else this.walkers(S.units, t, dt, 0.76, 0.9, 60, 96, 'i');
  },

  // ---------------- 合成の祭壇 ----------------
  altar(t, dt) {
    const c = this.ctx, w = this.w, h = this.h, u = UI.sel && G.unit(UI.sel);
    const aw = Math.min(w * 0.78, 640), ah = aw * 324 / 720, ax = w / 2, ab = h * 0.72;
    this.glowPool(ax, ab - ah * 0.35, aw * 0.7, '#8fa8ff', 0.12);
    if (IMG['prop-altar']) c.drawImage(IMG['prop-altar'], ax - aw / 2, ab - ah, aw, ah);
    const top = ab - ah * 0.62;
    if (!u) { this.label('下の一覧から影を選んで、祭壇に立たせよう', ax, top - 80, 16, '#e8dcff'); return; }
    const us = Math.min(h * 0.3, 230), ux = ax, uy = top - us * 0.38;
    // light column
    const g = c.createRadialGradient(ux, top, 0, ux, top, us * 0.9); g.addColorStop(0, 'rgba(190,180,255,0.32)'); g.addColorStop(1, 'rgba(190,180,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(ux, top - us * 0.3, us * 0.6, us * 0.9, 0, 0, Math.PI * 2); c.fill();
    const pouring = this.pour && t - this.pour.t0 < 1.4;
    Art.drawUnit(c, ux, uy, us, u, t, { fierce: pouring });
    if (u.tier >= 4) { this.label('最上位の黒影です', ax, top - us - 20, 16, '#ffb0f0'); return; }
    // five lantern fires around the shadow
    const need = fusionNeeds(u), keys = Object.keys(need);
    const R = Math.min(w * 0.36, 300), cy = uy - us * 0.05;
    keys.forEach((k, i) => {
      const color = k.slice(5), ang = Math.PI + (i + 0.5) * Math.PI / keys.length;
      let fx = ux + Math.cos(ang) * R, fy = cy + Math.sin(ang) * R * 0.55 + Math.sin(t * 2 + i) * 4;
      if (pouring) { const p = U.clamp((t - this.pour.t0) / 0.7, 0, 1); fx = U.lerp(fx, ux, p * p); fy = U.lerp(fy, uy, p * p); }
      const have = G.count(k), ok = have >= need[k], col = COLORS[color].glow;
      this.flame(fx, fy, 30, col, t + i, ok ? 1 : 0.45);
      if (!pouring) {
        this.label(`${COLORS[color].name}`, fx, fy + 30, 12, col);
        this.label(`必要 ${need[k]}（${have}）`, fx, fy + 46, 11, ok ? '#c8ffd4' : '#ff9a9a', 'center', '500');
      }
    });
    if (pouring && !this.pour.burst && t - this.pour.t0 > 0.7) { this.pour.burst = true; this.burst(ux, uy, '#ffffff', 50, true); }
    // preview of the next stage
    const nx = w < 700 ? w - 70 : ux + R + 90, ny = w < 700 ? 250 : uy, ns = w < 700 ? 90 : us * 0.62;
    if (!pouring) {
      Art.drawUnit(c, nx, ny, ns, { species: u.species, tier: u.tier + 1, shiny: u.shiny, id: u.id }, t, { slot: 2 });
      this.label('合成後', nx, ny - ns * 0.68, 12, '#cfc3ff', 'center', '500');
      this.label(TIERS[u.tier + 1].name, nx, ny + ns * 0.62, 15, '#ffd88a');
    }
  },
  flame(x, y, s, col, t, a = 1) {
    const c = this.ctx; c.save(); c.globalAlpha = a;
    const g = c.createRadialGradient(x, y, 0, x, y, s * 1.6); g.addColorStop(0, Art.alpha(col, 0.5)); g.addColorStop(1, Art.alpha(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, s * 1.6, 0, Math.PI * 2); c.fill();
    const fl = Math.sin(t * 9) * 0.08;
    c.fillStyle = col; c.beginPath();
    c.moveTo(x, y - s * (0.9 + fl)); c.bezierCurveTo(x + s * 0.55, y - s * 0.3, x + s * 0.5, y + s * 0.45, x, y + s * 0.5);
    c.bezierCurveTo(x - s * 0.5, y + s * 0.45, x - s * 0.55, y - s * 0.3, x, y - s * (0.9 + fl)); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x, y + s * 0.15, s * 0.18, s * 0.28, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  },

  // ---------------- ボスの旅路 ----------------
  journey(t) {
    const c = this.ctx, w = this.w, h = this.h, S = G.S;
    const camp = BOSSES.filter((b) => b.kind === 'campaign');
    const narrow = w < 700;
    const pos = camp.map((b, i) => narrow ? { x: w * (i % 2 ? 0.7 : 0.3), y: h * (0.3 + i * 0.085) } : { x: w * (0.12 + i * 0.19), y: h * (i % 2 ? 0.3 : 0.44) });
    // path
    c.setLineDash([2, 9]); c.lineCap = 'round'; c.lineWidth = 3;
    for (let i = 0; i < pos.length - 1; i++) {
      const done = G.bossState(camp[i].id).kills > 0;
      c.strokeStyle = done ? 'rgba(255,200,120,0.9)' : 'rgba(200,190,255,0.25)';
      const a = pos[i], b = pos[i + 1];
      c.beginPath(); c.moveTo(a.x, a.y + 30); c.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + 70, b.x, b.y + 30); c.stroke();
    }
    c.setLineDash([]);
    const target = camp.find((b) => G.bossUnlocked(b) && !G.bossState(b.id).kills);
    const size = Math.min(w * (narrow ? 0.22 : 0.12), h * (narrow ? 0.13 : 0.2), 150);
    camp.forEach((b, i) => this.bossNode(b, pos[i].x, pos[i].y, size, t, b === target));
    // regular bosses
    const ry = narrow ? h * 0.84 : h * 0.79;
    this.label('— 通常ボス —', w / 2, ry - size * 0.85, 13, '#bfb3e8', 'center', '500');
    BOSSES.filter((b) => b.kind !== 'campaign').forEach((b, i) => this.bossNode(b, w * (i ? 0.64 : 0.36), ry - size * 0.25, size * 0.8, t, b.kind === 'wander' && G.bossUnlocked(b)));
  },
  bossNode(b, x, y, size, t, pulse) {
    const c = this.ctx, ok = G.bossUnlocked(b), st = G.bossState(b.id), hov = this.hoverId === 'B' + b.id;
    const glow = Art.BOSS_GLOW[b.id];
    this.glowPool(x, y + size * 0.36, size * 0.7, ok ? glow : '#555577', ok ? 0.35 : 0.12);
    if (pulse) { const p = (t % 1.6) / 1.6; c.strokeStyle = Art.alpha(glow, 1 - p); c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + size * 0.36, size * (0.4 + p * 0.5), size * (0.12 + p * 0.15), 0, 0, Math.PI * 2); c.stroke(); }
    Art.drawBoss(c, x, y, size * (hov ? 1.06 : 1), b.id, t, { alpha: ok ? 1 : 0.22 });
    this.label(b.name, x, y + size * 0.56, 14, ok ? '#fff' : '#8f89aa');
    let sub = '';
    if (!ok) sub = G.S.lv < b.reqLv ? `🔒 Lv${b.reqLv}で解放` : b.kind === 'wander' ? `次の出現 ${U.fmtTime(G.S.wander.nextAt - G.now())}` : '🔒 前のボスを倒すと解放';
    else if (b.kind === 'wander') sub = `出現中 ・ あと ${U.fmtTime(G.S.wander.until - G.now())}`;
    else sub = (b.leveled ? `Lv${st.lv}` : '') + (st.kills ? `　討伐 ${st.kills}` : '');
    if (sub) this.label(sub, x, y + size * 0.56 + 18, 12, ok ? '#ffd88a' : '#7f7a99', 'center', '500');
    if (pulse && b.kind === 'campaign') this.bubble(x + size * 0.3, y - size * 0.5, '次はここ', glow);
    this.hit('B' + b.id, x - size * 0.5, y - size * 0.5, size, size * 1.2, () => UI.bossSheet(b.id));
  },

  // ---------------- くじの社: the lantern is DOM (.glant); this only times the pull and bursts on it ----------------
  shrine(t) {
    if (!this.pull) return;
    const e = t - this.pull.t0, el = document.querySelector('.glant'), r = el ? el.getBoundingClientRect() : { left: this.w / 2, top: this.h / 3, width: 0, height: 0 };
    const x = r.left + r.width / 2, y = r.top + r.height * 0.62;
    if (e >= 0.9 && !this.pull.burst) { this.pull.burst = true; this.burst(x, y, this.pull.col, 90, true); this.burst(x, y, '#ffffff', 30, false); }
    if (e > 1.3) { const res = this.pull.res; this.pull = null; if (el) el.classList.remove('shake'); UI.drawResults(res); }
  },
  startPull(res) {
    const best = ['SSR', 'SR', 'R', 'N'].find((k) => res.some((r) => r.tier === k));
    this.pull = { t0: performance.now() / 1000, res, col: { SSR: '#ff7ae6', SR: '#ffd43a', R: '#6fb6ff', N: '#ffffff' }[best] };
  },

  // ---------------- shared particles ----------------
  burst(x, y, col, n, big) {
    const cc = col.startsWith('hsl') ? '#ffffff' : col;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = U.rand(60, big ? 480 : 300); this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 260, life: U.rand(0.35, 0.9), max: 0.9, size: U.rand(2, 5), col: cc }); }
    this.fx.push({ x, y, ring: true, r: 10, vr: big ? 420 : 260, life: 0.5, max: 0.5, col: cc, vx: 0, vy: 0 });
  },
  drawFx(dt) {
    const c = this.ctx; c.globalCompositeOperation = 'lighter';
    for (const P of this.fx) {
      P.life -= dt; P.x += P.vx * dt; P.y += P.vy * dt; P.vy += (P.g || 0) * dt; P.vx *= 0.97;
      const a = Math.max(0, P.life / P.max);
      if (P.ring) { c.strokeStyle = Art.alpha(P.col, a * 0.8); c.lineWidth = 3 * a + 1; c.beginPath(); c.arc(P.x, P.y, P.r += P.vr * dt, 0, Math.PI * 2); c.stroke(); continue; }
      c.fillStyle = Art.alpha(P.col, a); c.beginPath(); c.arc(P.x, P.y, P.size * (0.4 + a * 0.6), 0, Math.PI * 2); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    this.fx = this.fx.filter((P) => P.life > 0);
  },
};
