// Image assets (AI-generated, processed by tools/process-art.py). Everything degrades to the
// procedural art in art.js while an image is missing or still loading.
const IMG = {};
const FR = {};   // per-unit animation frames, filled by Assets.sliceFrames()
const Assets = {
  list() {
    const n = [];
    for (const c of BASE_COLORS) for (const l of BASE_LINEAGES) n.push(`unit-${c}.${l}`);
    n.push('unit-dragon', 'unit-divine');
    for (const b of BOSSES) n.push('boss-' + b.id);
    const units = n.slice();
    for (const u of units) n.push(u + '.eyes');
    n.push('icon-garden', 'icon-inn', 'icon-fuse', 'icon-boss', 'icon-draw', 'icon-shop', 'item-fire', 'item-charm', 'item-wick', 'cur-coin', 'cur-gem', 'cur-fuku',
      'bg-mid', 'bg-near', 'prop-lantern', 'prop-altar', 'prop-shrine-lantern');
    if (typeof FRAMES !== 'undefined') for (const k in FRAMES) n.push('f-' + k.slice(5), 'f-' + k.slice(5) + '.eyes');
    n.push(...Object.values(DECOR).map((d) => d.img), 'g-ground', 'g-weeds', 'b-inn', 'b-shop', 'b-shrine', 'b-altar', 'b-gate', 'env-trees', 'env-sakura', 'bg-inn', 'bg-shop', 'bg-shrine', 'bg-altar', 'bg-journey', 'bg-battle');
    return n.map((k) => [k, `assets/img/${k}.webp`]).concat([['bg-sky', 'assets/img/bg-sky.jpg']]);
  },
  load() {
    return Promise.all(this.list().map(([k, src]) => new Promise((res) => {
      const im = new Image(); im.onload = () => { IMG[k] = im; res(); }; im.onerror = () => res(); im.src = src;
    }))).then(() => this.sliceFrames());
  },
  // Animation strips (tools/frames.py) -> one canvas per frame: FR['unit-x'] = [{ im, eyes, meta }] x 8.
  sliceFrames() {
    if (typeof FRAMES === 'undefined') return;
    for (const [key, F] of Object.entries(FRAMES)) {
      const b = IMG['f-' + key.slice(5)], e = IMG['f-' + key.slice(5) + '.eyes'];
      if (!b || !e) continue;
      const fs = b.naturalHeight, cut = (im, i) => { const c = document.createElement('canvas'); c.width = c.height = fs; c.getContext('2d').drawImage(im, i * fs, 0, fs, fs, 0, 0, fs, fs); return c; };
      FR[key] = F.meta.map((meta, i) => ({ im: cut(b, i), eyes: cut(e, i), meta, type: F.type }));
    }
  },
  // Sprite for a species: rare colors reuse the base lineage art of the white variant.
  unitKey(sp) {
    if (sp.lineage === 'dragon' || sp.lineage === 'divine') return 'unit-' + sp.lineage;
    const c = BASE_COLORS.includes(sp.color) ? sp.color : 'white';
    return `unit-${c}.${sp.lineage}`;
  },
  src(k) { return k === 'bg-sky' ? 'assets/img/bg-sky.jpg' : `assets/img/${k}.webp`; },
};
