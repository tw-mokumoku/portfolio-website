// Procedural "shadow with light" art: chibi silhouettes + colored rim light, glowing eyes,
// patterns, aura and particles that grow with tier. Everything is drawn in a 100×100 unit box
// (origin = center, ground at y≈40, front faces +x) and scaled.
// When real illustrations arrive, they can replace SHAPES per lineage/boss while the light
// layers (rim, glow, aura, particles) stay code-driven.

const BODY = '#07070d';
const TIER0 = '#454b5c';

function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill(); }
function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
function band(c, w, x1, y1, cx, cy, x2, y2) { c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke(); }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// Unit silhouettes. a = anim params, sp = species.
const SHAPES = {
  beast(c, a, sp) {
    // tail (bushy, wagging)
    c.save(); c.translate(-14, 20); c.rotate(-0.5 + a.wag * 0.35);
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-10, -6, -30, -16, -26, -40); c.bezierCurveTo(-18, -34, -6, -22, 6, -6); c.closePath(); c.fill();
    ell(c, -24, -36, 8, 10, -0.3);
    c.restore();
    ell(c, -2, 22, 22, 15);                           // body
    for (const lx of [-16, -6, 6, 14]) rrect(c, lx - 3.5, 28 + (lx % 2 ? a.step : -a.step), 7, 12, 3.5); // legs
    ell(c, 10, -4, 21, 19);                            // head
    ell(c, 27, 3, 9, 6.5);                             // snout
    c.save(); c.translate(0, a.ear);                   // ears
    poly(c, [-6, -14, -4, -38, 8, -20]); poly(c, [12, -20, 24, -40, 28, -12]);
    c.restore();
  },
  bird(c, a, sp) {
    poly(c, [-20, 26, -36, 34, -32, 22]);              // tail feathers
    ell(c, 0, 8, 25, 29);                              // round owl body
    poly(c, [-14, -14, -16, -30, -4, -20]); poly(c, [12, -20, 20, -32, 20, -14]); // tufts
    c.save(); c.translate(-6, 6); c.rotate(-0.35 + a.flap * 0.45); ell(c, -10, 2, 10, 20, 0.35); c.restore(); // wing
    poly(c, [24, -2, 33, 2, 24, 7]);                   // beak
    rrect(c, -8, 34, 5, 7, 2); rrect(c, 5, 34, 5, 7, 2); // feet
  },
  bug(c, a, sp) {
    c.save(); c.globalAlpha *= 0.9;
    c.save(); c.translate(-4, -6); c.rotate(-0.6 + a.flap * 0.5); ell(c, -6, -16, 9, 18, -0.5); c.restore();
    c.save(); c.translate(4, -6); c.rotate(0.3 - a.flap * 0.5); ell(c, 4, -18, 8, 16, 0.4); c.restore();
    c.restore();
    for (const lx of [-14, -2, 10]) band(c, 3.5, lx, 26, lx - 3, 34 + a.step, lx - 6, 40);  // legs
    ell(c, -2, 14, 26, 19);                            // shell
    ell(c, 24, 14, 12, 11);                            // head
    band(c, 2.5, 26, 4, 30, -10 + a.ear, 22, -18);     // antennae
    band(c, 2.5, 30, 5, 40, -6 + a.ear, 38, -16);
    ell(c, 22, -18, 3.5, 3.5); ell(c, 38, -16, 3.5, 3.5);
    if (sp.color === 'gold') poly(c, [30, 8, 46, -4, 34, 14]); // beetle horn
  },
  doll(c, a, sp) {
    c.beginPath(); c.moveTo(-15, 40); c.quadraticCurveTo(-18, 14, -11, 6); c.lineTo(13, 6); c.quadraticCurveTo(20, 14, 17, 40); c.closePath(); c.fill(); // kimono
    c.save(); c.translate(0, 12); c.rotate(a.wag * 0.15); ell(c, 15, 8, 6, 10, -0.5); c.restore(); // sleeve
    ell(c, 2, -12, 21, 20);                           // big head
    c.beginPath(); c.arc(2, -14, 22, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill(); // hair cap
    ell(c, -16, -4, 6, 10);                            // side hair
    if (sp.color === 'gold') { poly(c, [-4, -32, -14, -52, 2, -36]); poly(c, [8, -36, 20, -54, 12, -32]); } // helmet crest
    else { ell(c, -4, -36, 6, 5); }                    // hair bun
  },
  tsukumo(c, a, sp) {
    rrect(c, -10, -34, 20, 6, 2);                      // top cap
    c.lineWidth = 3; c.beginPath(); c.arc(0, -36, 8, Math.PI, 0); c.stroke(); // handle
    ell(c, 0, 4, 24, 30);                              // paper body
    rrect(c, -12, 30, 24, 6, 2);                       // bottom cap
    rrect(c, -10, 34, 6, 7 + a.step, 2); rrect(c, 4, 34, 6, 7 - a.step, 2); // little feet
    c.save(); c.translate(22, 10); c.rotate(0.3 + a.wag * 0.2); ell(c, 4, 0, 6, 3); c.restore(); // tongue / arm nub
  },
  dragon(c, a, sp) {
    c.lineCap = 'round';
    c.lineWidth = 15; c.beginPath(); c.moveTo(-40, 30 + a.wag * 4); c.bezierCurveTo(-30, 0, -6, 40, 6, 6); c.stroke(); // serpentine body
    poly(c, [-44, 30, -50, 20, -38, 26]);
    ell(c, 16, -8, 16, 14);                            // head
    ell(c, 32, -4, 10, 7);                             // snout
    band(c, 3, 10, -20, 4, -36, -6, -40); band(c, 3, 18, -20, 18, -36, 10, -44); // antler horns
    band(c, 1.5, 38, -2, 50, -6 + a.ear * 2, 56, 2); // whisker
    rrect(c, 2, 14, 6, 10, 3);                         // arm
  },
  divine(c, a, sp) {
    c.save(); c.translate(-20, 6); c.rotate(-0.4 + a.wag * 0.3);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-14, -14, -10, -28); c.quadraticCurveTo(-4, -16, 4, -4); c.closePath(); c.fill(); c.restore(); // flame tail
    ell(c, -4, 12, 22, 13);                            // body
    for (const lx of [-18, -10, 6, 14]) rrect(c, lx - 2.5, 20 + (lx % 4 ? a.step : -a.step), 5, 20, 2.5); // slim legs
    c.beginPath(); c.moveTo(8, 6); c.quadraticCurveTo(14, -10, 16, -16); c.lineTo(28, -12); c.quadraticCurveTo(22, 0, 18, 10); c.closePath(); c.fill(); // neck
    ell(c, 22, -18, 12, 10);                           // head
    ell(c, 32, -14, 7, 5);                             // muzzle
    band(c, 3, 20, -26, 22, -38, 28, -46);             // single horn
    for (let i = 0; i < 4; i++) poly(c, [8 + i * 4, -10 - i * 3, 2 + i * 4, -16 - i * 4 + a.ear, 12 + i * 4, -14 - i * 3]); // mane flames
  },
};
// Eye positions per lineage: [x, y, r]
const EYES = {
  beast: [[8, -6, 4.6], [21, -6, 4.2]],
  bird: [[4, -4, 6.2], [18, -4, 5.6]],
  bug: [[24, 11, 3.6], [32, 11, 3.2]],
  doll: [[6, -10, 4.2], [17, -10, 3.8]],
  tsukumo: [[-2, 0, 6], [13, 0, 5.4]],
  dragon: [[14, -12, 4], [24, -12, 3.6]],
  divine: [[22, -21, 3.2], [29, -21, 2.8]],
};

const Art = {
  bufs: {},
  buf(key, S) {
    let b = this.bufs[key];
    if (!b) { b = this.bufs[key] = document.createElement('canvas'); }
    if (b.width !== S) { b.width = b.height = S; }
    return b;
  },
  glowOf(color, t, shiny) {
    const c = COLORS[color];
    if (c.glow === 'rainbow') return `hsl(${(t * 70) % 360},100%,65%)`;
    return shiny ? c.glow2 : c.glow;
  },
  // Which animation frame to show (null = the single sprite). 0 idle, 1-3 walk, 4 crouch, 5 dash, 6 jump, 7 asleep.
  frameOf(fr, t, ph, o) {
    if (!fr) return null;
    if (o.frame != null) return o.frame;
    if (o.pose === 'charge') return 5;
    if (o.pose === 'crouch') return 4;
    const fly = fr[0].type === 'flyer';
    if (o.moving || fly) return [1, 2, 3, 2][Math.floor(t * (fly ? 10 : 7) + ph * 3) & 3];
    return 0;
  },
  anim(t, seed, o) {
    const ph = (seed % 1000) / 159;
    const charge = o.pose === 'charge';
    const blink = (Math.sin(t * 0.9 + ph * 3) > 0.985);
    if (o.framed) {   // painted frames carry the motion: no squash/stretch, only a slight hover for flyers
      return { t, ph, charge, blink, bob: o.fly ? Math.sin(t * 3 + ph) * 1.5 : 0, sx: 1, sy: 1, wag: 0, flap: 0, ear: 0, step: 0 };
    }
    return {
      t, ph, charge, blink,
      bob: charge ? 0 : Math.abs(Math.sin(t * 3.2 + ph)) * -3,
      sx: charge ? 1.18 : 1 + Math.sin(t * 6.4 + ph) * 0.015,
      sy: charge ? 0.86 : 1 - Math.sin(t * 6.4 + ph) * 0.02,
      wag: Math.sin(t * 4 + ph),
      flap: Math.sin(t * (charge ? 18 : 5) + ph),
      ear: Math.sin(t * 2.3 + ph) > 0.92 ? -2 : 0,
      step: charge ? Math.sin(t * 30) * 2 : 0,
    };
  },

  // u: {id?, species, tier, shiny?}. o: {pose, flip, alpha, noFx}
  drawUnit(ctx, x, y, size, u, t, o = {}) {
    const sp = species(u.species), tier = u.tier || 0, seed = U.hash(u.id || u.species);
    const glow = this.glowOf(sp.color, t, u.shiny);
    const ikey = Assets.unitKey(sp), fr = FR[ikey], fi = this.frameOf(fr, t, (seed % 1000) / 159, o), F = fi != null ? fr[fi] : null;
    if (F) o = Object.assign({}, o, { framed: true, fly: F.type === 'flyer' });
    const box = F ? [-75, -112, 150] : [-50, -62, 100];
    const S = Math.ceil(size * (F ? 2.4 : 1.5)), k = size / 100;
    const off = this.buf('u' + (o.slot || 0) + (F ? 'f' : ''), S), oc = off.getContext('2d');
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.globalAlpha = 1; oc.clearRect(0, 0, S, S);
    const a = this.anim(t, seed, o);
    const flip = o.flip ? -1 : 1;
    const xf = (dx, dy) => { oc.setTransform(k * flip * a.sx, 0, 0, k * a.sy, S / 2 + dx, S / 2 + dy + a.bob * k); };
    const shape = (fill, dx, dy) => { xf(dx, dy); oc.fillStyle = fill; oc.strokeStyle = fill; SHAPES[sp.lineage](oc, a, sp); };

    const img = F ? F.im : IMG[ikey], eyes = F ? F.eyes : IMG[ikey + '.eyes'];
    if (img) {
      // Illustrated sprite: tinted copy = rim light, original black copy offset on top, eyes re-tinted.
      const r = [0, 1.7, 2.4, 3, 3.6][tier] * k;
      const put = (c, im, dx, dy) => { c.setTransform(k * flip * a.sx, 0, 0, k * a.sy, S / 2 + dx, S / 2 + dy + a.bob * k); c.drawImage(im, box[0], box[1], box[2], box[2]); };
      const meta = F ? F.meta : SPRITE_META[ikey] || [];
      o = Object.assign({}, o, { box });
      if (tier === 0) {
        if (o.tint) oc.drawImage(this.tinted(img, o.tint, S, put), 0, 0);
        else {
          // 淡影: a soft pastel silhouette with a light rim — cute even before it gains real light.
          const pc = this.pastel(sp.color, t);
          oc.drawImage(this.tinted(img, pc.light, S, put), 0, 0);
          oc.globalCompositeOperation = 'source-atop';
          oc.drawImage(this.tinted(img, pc.base, S, put, -2.4 * k * flip, 2.4 * k), 0, 0);
          oc.globalCompositeOperation = 'source-over';
          this.face(oc, eyes, meta, a, o, { body: pc.base, line: '#2a1d3a', pupil: '#2a1d3a' }, 0, 0, k, S, flip, true);
        }
      } else {
        oc.drawImage(this.tinted(img, glow, S, put), 0, 0);
        put(oc, img, -r * flip, r);
      // Glowing patterns (深影+): drawn only on top of the silhouette.
      if (tier >= 3) {
        xf(-r * flip, r);
        oc.globalCompositeOperation = 'source-atop';
        const rnd = U.seeded(seed);
        const pulse = tier === 4 ? 0.55 + 0.45 * Math.sin(t * 3 + a.ph) : 0.7;
        oc.strokeStyle = glow; oc.globalAlpha = pulse; oc.lineWidth = tier === 4 ? 2.2 : 1.6; oc.lineCap = 'round';
        for (let i = 0; i < 2 + tier; i++) {
          const sx = -24 + rnd() * 40, sy = -10 + rnd() * 40;
          oc.beginPath(); oc.moveTo(sx, sy);
          oc.bezierCurveTo(sx + 10, sy - 10 + rnd() * 6, sx + 14, sy + 8, sx + 22 * (rnd() > 0.5 ? 1 : 0.6), sy - 4);
          oc.stroke();
          oc.beginPath(); oc.arc(sx, sy, 1.8, 0, Math.PI * 2); oc.fillStyle = glow; oc.fill();
        }
        oc.globalAlpha = 1; oc.globalCompositeOperation = 'source-over';
      }

        this.face(oc, eyes, meta, a, o, { body: BODY, line: tier >= 2 ? glow : '#fff', tint: tier >= 2 ? glow : null }, -r * flip, r, k, S, flip, false);
      }
      oc.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      if (tier === 0) shape(o.tint || TIER0, 0, 0);
      else {
        const r = [0, 1.7, 2.4, 3, 3.6][tier] * k;
        shape(glow, 0, 0);
        shape(BODY, -r * flip, r);
      }
      // Glowing patterns (深影+): drawn only on top of the silhouette.
      if (tier >= 3) {
        xf(0, 0);
        oc.globalCompositeOperation = 'source-atop';
        const rnd = U.seeded(seed);
        const pulse = tier === 4 ? 0.55 + 0.45 * Math.sin(t * 3 + a.ph) : 0.7;
        oc.strokeStyle = glow; oc.globalAlpha = pulse; oc.lineWidth = tier === 4 ? 2.2 : 1.6; oc.lineCap = 'round';
        for (let i = 0; i < 2 + tier; i++) {
          const sx = -24 + rnd() * 40, sy = -10 + rnd() * 40;
          oc.beginPath(); oc.moveTo(sx, sy);
          oc.bezierCurveTo(sx + 10, sy - 10 + rnd() * 6, sx + 14, sy + 8, sx + 22 * (rnd() > 0.5 ? 1 : 0.6), sy - 4);
          oc.stroke();
          oc.beginPath(); oc.arc(sx, sy, 1.8, 0, Math.PI * 2); oc.fillStyle = glow; oc.fill();
        }
        oc.globalAlpha = 1; oc.globalCompositeOperation = 'source-over';
      }
      // Eyes: big and round (cute) normally, sharp slits when charging (cool).
      xf(0, 0);
      for (const [ex, ey, er] of EYES[sp.lineage]) {
        if (a.charge || (tier >= 3 && o.fierce)) {
          oc.fillStyle = tier >= 2 ? glow : '#fff';
          oc.beginPath(); oc.ellipse(ex, ey, er * 1.1, er * 0.38, -0.25, 0, Math.PI * 2); oc.fill();
        } else if (a.blink) {
          oc.fillStyle = tier >= 2 ? glow : '#dfe6ff'; oc.fillRect(ex - er, ey - 0.6, er * 2, 1.4);
        } else {
          oc.fillStyle = tier >= 2 ? glow : '#f2f5ff';
          oc.beginPath(); oc.arc(ex, ey, er, 0, Math.PI * 2); oc.fill();
          oc.fillStyle = tier >= 2 ? '#ffffff' : '#11131c';
          oc.beginPath(); oc.arc(ex + er * 0.25, ey + er * 0.1, er * (tier >= 2 ? 0.35 : 0.55), 0, Math.PI * 2); oc.fill();
          oc.fillStyle = '#fff'; oc.beginPath(); oc.arc(ex - er * 0.3, ey - er * 0.35, er * 0.25, 0, Math.PI * 2); oc.fill();
        }
      }

    }
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    // Aura behind (深影+), flickering flame wisps.
    if (tier >= 3 && !o.noFx) {
      const g = ctx.createRadialGradient(x, y + size * 0.3, 0, x, y + size * 0.3, size * 0.7);
      g.addColorStop(0, this.alpha(glow, tier === 4 ? 0.45 : 0.3)); g.addColorStop(1, this.alpha(glow, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + size * 0.3, size * 0.7, size * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < (tier === 4 ? 7 : 4); i++) {
        const p = (t * 0.6 + i / 7 + a.ph) % 1, wx = x + Math.sin(i * 2.1 + a.ph) * size * 0.32 + Math.sin(t * 3 + i) * 3;
        const wy = y + size * 0.38 - p * size * 0.75;
        ctx.fillStyle = this.alpha(glow, (1 - p) * 0.5);
        ctx.beginPath(); ctx.ellipse(wx, wy, size * 0.05 * (1 - p * 0.5), size * 0.11 * (1 - p * 0.5), 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (tier >= 1) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = [0, 5, 10, 16, 24][tier] * k * (tier === 4 ? 1 + 0.35 * Math.sin(t * 3 + a.ph) : 1);
    }
    ctx.drawImage(off, x - S / 2, y - S / 2);
    ctx.shadowBlur = 0;
    // Sparkles: 黒影 orbiting motes, shiny twinkles.
    if (!o.noFx && (tier === 4 || u.shiny)) {
      ctx.globalCompositeOperation = 'lighter';
      const n = tier === 4 ? 9 : 0;
      for (let i = 0; i < n; i++) {
        const ang = t * 1.2 + i * (Math.PI * 2 / n), rr = size * (0.45 + 0.06 * Math.sin(t * 2 + i));
        const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr * 0.45 - size * 0.05 + Math.sin(t * 4 + i) * 3;
        ctx.fillStyle = this.alpha(glow, 0.8); ctx.beginPath(); ctx.arc(px, py, size * 0.018 + 0.6, 0, Math.PI * 2); ctx.fill();
      }
      if (u.shiny) {
        for (let i = 0; i < 3; i++) {
          const ph = (t * 0.8 + i / 3) % 1, s = Math.sin(ph * Math.PI) * size * 0.07;
          const px = x + Math.sin(i * 7.3 + seed) * size * 0.4, py = y - size * 0.3 + Math.cos(i * 3.1 + seed) * size * 0.25;
          this.star(ctx, px, py, s, '#fff');
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  },

  PASTEL: {
    white: ['#dfe6fb', '#aeb9de'], indigo: ['#a9cdf7', '#6e9ad6'], vermil: ['#ffc2a6', '#e7866a'], gold: ['#ffe4a0', '#e2b54e'],
    black: ['#d5c1f5', '#9c84d0'], moon: ['#e6f1ff', '#a9c6ef'], azure: ['#aaf0ff', '#55c4e6'],
  },
  pastel(color, t) {
    if (color === 'rainbow') { const hh = (t * 70) % 360; return { light: `hsl(${hh},90%,88%)`, base: `hsl(${hh},70%,72%)` }; }
    const [light, base] = this.PASTEL[color]; return { light, base };
  },
  // Eyes & expression over an illustrated sprite. expr: normal | blink | happy | fierce. Blush makes them cute.
  face(oc, eyes, meta, a, o, col, dx, dy, k, S, flip, pastel) {
    if (!meta.length) return;
    const expr = o.expr || (a.charge ? 'fierce' : a.blink ? 'blink' : 'normal');
    oc.setTransform(k * flip * a.sx, 0, 0, k * a.sy, S / 2 + dx, S / 2 + dy + a.bob * k);
    const bx = o.box || [-50, -62, 100];
    const E = meta.map((m) => ({ x: bx[0] + bx[2] * m.x, y: bx[1] + bx[2] * m.y, rx: bx[2] * m.rx, ry: bx[2] * m.ry }));
    if (expr !== 'fierce') { oc.fillStyle = pastel ? 'rgba(255,110,140,0.55)' : 'rgba(255,120,160,0.42)'; for (const e of E) { oc.beginPath(); oc.ellipse(e.x, e.y + e.ry * 1.25, e.rx * 0.75, e.ry * 0.38, 0, 0, Math.PI * 2); oc.fill(); } }
    const putEyes = () => {
      if (!eyes) return;
      if (col.tint) { oc.setTransform(1, 0, 0, 1, 0, 0); oc.drawImage(this.tinted(eyes, col.tint, S, (c, im) => { c.setTransform(k * flip * a.sx, 0, 0, k * a.sy, S / 2 + dx, S / 2 + dy + a.bob * k); c.drawImage(im, bx[0], bx[1], bx[2], bx[2]); }), 0, 0); oc.setTransform(k * flip * a.sx, 0, 0, k * a.sy, S / 2 + dx, S / 2 + dy + a.bob * k); }
      else if (pastel) { oc.fillStyle = col.pupil; for (const e of E) { oc.beginPath(); oc.ellipse(e.x, e.y, e.rx * 0.97, e.ry * 0.97, 0, 0, Math.PI * 2); oc.fill(); } oc.drawImage(eyes, bx[0], bx[1], bx[2], bx[2]); }
    };
    const cover = (sc = 1.18) => { oc.fillStyle = col.body; for (const e of E) { oc.beginPath(); oc.ellipse(e.x, e.y, e.rx * sc, e.ry * sc, 0, 0, Math.PI * 2); oc.fill(); } };
    if (expr === 'normal') putEyes();
    else if (expr === 'blink' || expr === 'happy') {
      cover(); oc.strokeStyle = col.line; oc.lineCap = 'round';
      for (const e of E) {
        oc.lineWidth = Math.max(1.6, e.ry * 0.38); oc.beginPath();
        if (expr === 'blink') { oc.moveTo(e.x - e.rx * 0.8, e.y + e.ry * 0.1); oc.quadraticCurveTo(e.x, e.y + e.ry * 0.55, e.x + e.rx * 0.8, e.y + e.ry * 0.1); }
        else { oc.moveTo(e.x - e.rx * 0.8, e.y + e.ry * 0.35); oc.quadraticCurveTo(e.x, e.y - e.ry * 0.75, e.x + e.rx * 0.8, e.y + e.ry * 0.35); }
        oc.stroke();
      }
    } else if (expr === 'fierce') {
      putEyes(); oc.fillStyle = col.body;
      for (const e of E) { oc.beginPath(); oc.moveTo(e.x - e.rx * 1.3, e.y - e.ry * 1.4); oc.lineTo(e.x + e.rx * 1.3, e.y - e.ry * 1.4); oc.lineTo(e.x + e.rx * 1.3, e.y + e.ry * 0.05); oc.lineTo(e.x - e.rx * 1.3, e.y - e.ry * 0.55); oc.closePath(); oc.fill(); }
    }
  },
  // Draw `im` via put() into a scratch buffer and recolor it to `fill` (keeps alpha).
  tinted(im, fill, S, put, dx = 0, dy = 0) {
    const t = this.buf('tint', S), tc = t.getContext('2d');
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, S, S);
    put(tc, im, dx, dy);
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = fill; tc.fillRect(0, 0, S, S);
    tc.globalCompositeOperation = 'source-over';
    return t;
  },
  star(ctx, x, y, s, col) {
    if (s <= 0.2) return;
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.22, y - s * 0.22); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.22, y + s * 0.22);
    ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.22, y + s * 0.22); ctx.lineTo(x - s, y); ctx.lineTo(x - s * 0.22, y - s * 0.22); ctx.closePath(); ctx.fill();
  },
  alpha(col, a) {
    if (col.startsWith('hsl')) return col.replace('hsl', 'hsla').replace(')', `,${a})`);
    const n = parseInt(col.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  },

  // ---------------- Bosses ----------------
  BOSS_GLOW: { tanuki: '#ffb36b', frog: '#7dff8a', moth: '#ffe066', kappa: '#4affd2', yakoto: '#ff4a3a', nushi: '#8f7bff', wander: '#c9b8ff' },
  BOSS_SHAPES: {
    tanuki(c, a) {
      c.save(); c.translate(26, 20); c.rotate(0.3 + a.wag * 0.12); ell(c, 14, -6, 18, 26, 0.5); c.restore(); // big tail
      ell(c, 0, 14, 30, 28);                                 // round body
      ell(c, -4, -24, 24, 21);                               // head
      ell(c, -24, -26, 9, 9); ell(c, 16, -26, 9, 9);         // ears
      ell(c, -26, -18, 8, 6);                                // nose bump
      poly(c, [-6, -44, 4, -62, 12, -46]);                   // leaf
      rrect(c, -22, 36, 14, 10, 5); rrect(c, 4, 36, 14, 10, 5);
    },
    frog(c, a) {
      ell(c, 0, 18, 44, 26);                                 // squat body
      ell(c, -22, -6, 13, 13); ell(c, 14, -10, 13, 13);      // eye bulges
      ell(c, -34, 38, 16, 7); ell(c, 30, 38, 16, 7);         // feet
      c.save(); c.translate(-36, 18); c.rotate(a.wag * 0.08); rrect(c, -8, 0, 12, 22, 6); c.restore();
    },
    moth(c, a) {
      const f = a.flap * 0.18;
      c.save(); c.rotate(-f); ell(c, -30, -16, 34, 22, -0.5); ell(c, -22, 18, 22, 16, 0.4); c.restore();
      c.save(); c.rotate(f); ell(c, 30, -16, 34, 22, 0.5); ell(c, 22, 18, 22, 16, -0.4); c.restore();
      ell(c, 0, 4, 9, 30);                                   // body
      ell(c, 0, -28, 9, 8);                                  // head
      band(c, 2.5, -3, -34, -14, -52, -22, -56); band(c, 2.5, 3, -34, 14, -52, 22, -56);
    },
    kappa(c, a) {
      ell(c, -16, 12, 22, 26, 0.2);                          // shell
      c.beginPath(); c.moveTo(-14, 44); c.quadraticCurveTo(-20, 0, 0, -6); c.quadraticCurveTo(20, 0, 16, 44); c.closePath(); c.fill(); // torso
      ell(c, 2, -24, 20, 19);                                // head
      ell(c, 2, -42, 15, 4);                                 // plate
      for (let i = 0; i < 7; i++) poly(c, [-16 + i * 5, -38, -14 + i * 5, -46, -11 + i * 5, -38]); // hair fringe
      poly(c, [18, -22, 34, -18, 18, -14]);                  // beak
      c.save(); c.translate(14, 8); c.rotate(-0.6 + a.wag * 0.2); rrect(c, 0, -4, 24, 8, 4); ell(c, 26, 0, 7, 6); c.restore(); // webbed arm
    },
    yakoto(c, a) {
      rrect(c, -20, -56, 40, 10, 3);                         // top cap
      ell(c, 0, -2, 44, 52);                                 // huge paper lantern
      rrect(c, -22, 46, 44, 10, 3);
      c.save(); c.translate(0, 26); c.rotate(a.wag * 0.12); rrect(c, -7, 0, 14, 34, 7); c.restore(); // long tongue
      for (let i = 0; i < 5; i++) { c.save(); c.translate(-30 + i * 15, -58); poly(c, [0, 0, -5, -12 - (i % 2) * 6 - a.flap * 3, 6, -4]); c.restore(); } // flames
    },
    nushi(c, a) {
      c.beginPath(); c.moveTo(-50, 10); c.quadraticCurveTo(-30, -26, 20, -20); c.quadraticCurveTo(48, -16, 50, 6); c.quadraticCurveTo(46, 30, 10, 32); c.quadraticCurveTo(-30, 34, -50, 10); c.closePath(); c.fill();
      poly(c, [-48, 8, -66, -10 + a.wag * 6, -62, 24 + a.wag * 6]);  // tail
      band(c, 2.5, 44, 4, 60, 12 + a.wag * 4, 70, 30);       // whiskers
      band(c, 2.5, 40, 10, 50, 26 - a.wag * 4, 46, 44);
      poly(c, [-6, -22, 6, -40, 16, -20]);                   // dorsal fin
    },
    wander(c, a) {
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const ang = (i / 24) * Math.PI * 2, r = 32 + Math.sin(ang * 5 + a.t * 2) * 5 + (ang > 0.3 && ang < 2.8 ? 8 : 0);
        const px = Math.cos(ang) * r, py = Math.sin(ang) * r * 0.9;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath(); c.fill();
      for (let i = 0; i < 4; i++) band(c, 5, -18 + i * 12, 26, -24 + i * 12 + a.wag * 6, 44, -16 + i * 12, 54);
    },
  },
  BOSS_EYES: {
    tanuki: [[-14, -26, 5], [4, -26, 5]],
    frog: [[-22, -8, 6], [14, -12, 6]],
    moth: [[-34, -18, 7], [34, -18, 7], [-4, -30, 2.4], [4, -30, 2.4]],
    kappa: [[0, -26, 4.4], [12, -26, 4]],
    yakoto: [[-14, -20, 7], [16, -16, 6], [-26, 4, 4], [24, 10, 4], [0, -36, 3.5], [-6, 16, 3], [10, -2, 3], [30, -30, 3], [-30, -32, 3]],
    nushi: [[30, -6, 4.5]],
    wander: [[-10, -8, 5], [10, -8, 5]],
  },
  drawBoss(ctx, x, y, size, id, t, o = {}) {
    const glow = this.BOSS_GLOW[id], k = size / 100, S = Math.ceil(size * 1.6);
    const off = this.buf('boss', S), oc = off.getContext('2d');
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, S, S);
    const a = { t, wag: Math.sin(t * 1.6), flap: Math.sin(t * 4), breathe: Math.sin(t * 1.8) };
    const sx = 1 + a.breathe * 0.02 + (o.hit || 0) * 0.06, sy = 1 - a.breathe * 0.02 - (o.hit || 0) * 0.04;
    const shake = (o.hit || 0) * 6;
    const xf = (dx, dy) => oc.setTransform(-k * sx, 0, 0, k * sy, S / 2 + dx + U.rand(-shake, shake), S / 2 + dy);  // faces left
    const shape = (fill, dx, dy) => { xf(dx, dy); oc.fillStyle = fill; oc.strokeStyle = fill; this.BOSS_SHAPES[id](oc, a); };
    const img = IMG['boss-' + id], eyes = IMG['boss-' + id + '.eyes'];
    if (img) {
      const jx = U.rand(-shake, shake), rim = Math.min(3.5 * k, 6);
      const put = (c, im, dx, dy) => { c.setTransform(k * sx, 0, 0, k * sy, S / 2 + dx + jx, S / 2 + dy); c.drawImage(im, -50, -62, 100, 100); };
      oc.drawImage(this.tinted(img, glow, S, put), 0, 0);
      put(oc, img, rim, rim);
      if (o.hit) { oc.globalCompositeOperation = 'source-atop'; oc.setTransform(1, 0, 0, 1, 0, 0); oc.fillStyle = `rgba(255,255,255,${o.hit * 0.35})`; oc.fillRect(0, 0, S, S); oc.globalCompositeOperation = 'source-over'; }
      if (eyes) { oc.setTransform(1, 0, 0, 1, 0, 0); oc.drawImage(this.tinted(eyes, glow, S, put, rim, rim), 0, 0); }
      oc.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      shape(glow, 0, 0);
      const rim = Math.min(3.5 * k, 6); shape(BODY, rim, rim);  // rim on top-left (light from the lanterns side)
      if (o.hit) { oc.globalCompositeOperation = 'source-atop'; oc.setTransform(1, 0, 0, 1, 0, 0); oc.fillStyle = `rgba(255,255,255,${o.hit * 0.35})`; oc.fillRect(0, 0, S, S); oc.globalCompositeOperation = 'source-over'; }
      xf(0, 0);
      const eyesOpen = Math.sin(t * 0.7) < 0.97;
      for (const [ex, ey, er] of this.BOSS_EYES[id]) {
        oc.fillStyle = glow;
        if (eyesOpen) { oc.beginPath(); oc.arc(ex, ey, er, 0, Math.PI * 2); oc.fill(); oc.fillStyle = '#fff'; oc.beginPath(); oc.arc(ex - er * 0.2, ey, er * 0.4, 0, Math.PI * 2); oc.fill(); }
        else oc.fillRect(ex - er, ey - 0.8, er * 2, 1.6);
      }
    }
    ctx.save();
    const g = ctx.createRadialGradient(x, y + size * 0.42, 0, x, y + size * 0.42, size * 0.8);
    g.addColorStop(0, this.alpha(glow, 0.22)); g.addColorStop(1, this.alpha(glow, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y + size * 0.42, size * 0.8, size * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = glow; ctx.shadowBlur = Math.min(22 * k, 26) * (1 + 0.25 * Math.sin(t * 2));
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.drawImage(off, x - S / 2, y - S / 2);
    ctx.restore();
  },
};
