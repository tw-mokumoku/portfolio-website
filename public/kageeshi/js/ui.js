// DOM layer on top of the World stage. The garden is the hub (World draws the town); every other place is
// its own page with a painted background, a header ribbon (back to the garden) and centred panels.
// Unit/boss pictures inside DOM are <canvas class="ucv"> repainted every frame by UI.paint().

const PAGES = {
  inn: { name: '影の宿', sub: '泊まっている影たち。部屋をタップすると詳しく見られる', icon: 'icon-inn' },
  fuse: { name: '合成の祭壇', sub: '灯火を注ぐと、影に光が宿る。見た目も強さも一段上がる', icon: 'icon-fuse' },
  boss: { name: '旅路', sub: '第1章 灯ともし村 ・ ボスは反撃しない。時間内に削り切れ', icon: 'icon-boss' },
  draw: { name: '福招きの社', sub: '大提灯を揺らして、福を招こう', icon: 'icon-draw' },
  shop: { name: '灯芯屋', sub: '灯芯・庭の飾り・灯珠の品', icon: 'icon-shop' },
};

const UI = {
  tab: 'garden', sel: null, sig: '', anims: [], parts: [], busy: new Set(), dispRatio: 1, dispTarget: null, bossHit: 0, showAll: false,
  innPage: 0, innFilter: 'all', drawKind: 'paid', shopTab: 'wick',

  init() {
    this.ov = document.getElementById('overlay');
    this.ov.addEventListener('click', (e) => { const h = e.target.closest('[data-home]'); if (h) this.go('garden', { from: [e.clientX, e.clientY] }); const n = e.target.closest('[data-nav]'); if (n) this.go(n.dataset.nav, { from: [e.clientX, e.clientY] }); });
    this.switchTo(G.S.battle ? 'boss' : 'garden');
  },
  // Page change with an ink wipe that opens from where you tapped.
  go(tab, o = {}) {
    if (tab === this.tab) { this.gmode = null; this.closeSheet(); if (o.then) o.then(); return this.render(); }
    if (o.instant) { this.switchTo(tab); if (o.then) o.then(); return; }
    if (this.wiping) return;
    this.wiping = true;
    const w = document.getElementById('wipe'), [x, y] = o.from || [innerWidth / 2, innerHeight / 2];
    w.style.setProperty('--x', x + 'px'); w.style.setProperty('--y', y + 'px');
    w.className = 'in';
    setTimeout(() => {
      this.switchTo(tab); if (o.then) o.then();
      w.className = 'out'; setTimeout(() => { w.className = ''; this.wiping = false; }, 450);
    }, 400);
  },
  switchTo(tab) {
    this.tab = tab; this.gmode = null;
    if (tab === 'fuse' && !(this.sel && G.unit(this.sel))) { const f = G.S.units.find((u) => !u.fusing && u.tier < 4); this.sel = f ? f.id : null; }
    this.closeSheet(); this.render();
  },

  // ---------- small helpers ----------
  ucv(u, size, extra = '') {
    const attrs = u.id && G.unit(u.id) ? `data-uid="${u.id}"` : `data-sp="${u.species}" data-tier="${u.tier || 0}" data-shiny="${u.shiny ? 1 : ''}"`;
    return `<canvas class="ucv" ${attrs} data-size="${size}" style="width:${size}px;height:${size}px" ${extra}></canvas>`;
  },
  bcv(id, size) { return `<canvas class="ucv" data-boss="${id}" data-size="${size}" style="width:${size}px;height:${size}px"></canvas>`; },
  fireIcon(color, s = 16) {
    const c = COLORS[color].glow === 'rainbow' ? '#fff' : COLORS[color].glow;
    return `<svg class="fi" width="${s}" height="${s}" viewBox="0 0 20 20"><path d="M10 1C13 6 16 8 16 12.5A6 6 0 0 1 4 12.5C4 9 7 7 7 4c1.5 1.2 2.2 2.6 2.2 4C11 6.5 11 4 10 1z" fill="${c}" style="filter:drop-shadow(0 0 3px ${c})"/><ellipse cx="10" cy="14" rx="2" ry="3" fill="#fff" opacity=".85"/></svg>`;
  },
  itemIcon(k, s = 18) {
    if (k.startsWith('fire:')) return this.fireIcon(k.slice(5).replace(/\*.*/, ''), s);
    if (k === 'charm') return `<img class="ii" src="${Assets.src('item-charm')}" style="width:${s}px;height:${s}px">`;
    if (k.startsWith('seed:')) return `<img class="ii" src="${Assets.src('item-wick')}" style="width:${s}px;height:${s}px">`;
    return '';
  },
  tierTag(t) { return `<span class="tier t${t}">${TIERS[t].name}</span>`; },
  unitLabel(u) { return `<span class="uname">${U.esc(species(u.species).name)}</span>${this.tierTag(u.tier)}`; },
  weakText(b) {
    if (!b.weak) return '<span class="chip">なし</span>';
    return b.weak.color ? `<span class="chip">${this.fireIcon(b.weak.color, 13)} ${COLORS[b.weak.color].name}</span>` : `<span class="chip">${LINEAGES[b.weak.lineage].name}</span>`;
  },
  toast(msg) {
    const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = msg;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 2200); setTimeout(() => el.remove(), 2700);
  },
  modal(html, setup) {
    const root = document.createElement('div'); root.className = 'modal';
    root.innerHTML = `<div class="box">${html}</div>`;
    document.body.appendChild(root);
    const close = () => { root.classList.add('closing'); setTimeout(() => root.remove(), 180); };
    root.addEventListener('click', (e) => { if (e.target === root) close(); });
    if (setup) setup(root, close);
    return close;
  },
  sheet(html, setup) {
    this.closeSheet();
    const root = document.createElement('div'); root.className = 'sheet-wrap';
    root.innerHTML = `<div class="sheet"><div class="handle"></div>${html}</div>`;
    document.body.appendChild(root);
    requestAnimationFrame(() => root.classList.add('open'));
    const close = () => { root.classList.remove('open'); setTimeout(() => root.remove(), 220); if (this._sheet === root) this._sheet = null; };
    root.addEventListener('click', (e) => { if (e.target === root || e.target.classList.contains('handle')) close(); });
    this._sheet = root; this._closeSheet = close;
    if (setup) setup(root, close);
    return close;
  },
  closeSheet() { if (this._sheet) this._closeSheet(); },

  hud() {
    const S = G.S, need = G.xpNeed(S.lv), p = S.xp / need, C = 2 * Math.PI * 17;
    document.getElementById('hud').innerHTML = `
      <div class="crest"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" class="trk"/><circle cx="22" cy="22" r="17" class="xp" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg><b>${S.lv}</b></div>
      <div class="brand">影絵師</div>
      <div class="money">
        <span class="pill"><img src="${Assets.src('cur-coin')}">${U.fmt(S.coin)}</span>
        <span class="pill" title="有償 ${S.gemPaid} / 無償 ${S.gemFree}"><img src="${Assets.src('cur-gem')}">${U.fmt(G.gems())}</span>
        <span class="pill"><img src="${Assets.src('cur-fuku')}">${S.fuku}</span>
      </div>`;
    const b = this.badges();
    document.querySelectorAll('[data-nav]').forEach((el) => { const d = b[el.dataset.nav], i = el.querySelector('.dot'); if (i) { i.textContent = d || ''; i.style.display = d ? '' : 'none'; } });
  },
  // Little red notices on buildings / nav buttons.
  badges() {
    const S = G.S;
    return {
      garden: S.lanterns.filter((L) => L.seed && G.ready(L)).length || '',
      inn: S.units.length >= S.roomCap ? '満' : '',
      fuse: S.units.some((u) => u.fusing) ? '…' : '',
      boss: S.battle || G.bossUnlocked(G.bossDef('wander')) ? '!' : '',
      draw: S.fuku > 0 ? S.fuku : '', shop: '',
    };
  },
  signature() {
    const S = G.S;
    return [this.tab, S.lanterns.map((L) => L.seed ? (G.ready(L) ? 'R' : 'g') : '-').join(''), S.units.filter((u) => u.fusing).length,
      S.units.length, S.battle ? (S.battle.over || 'on') : '', G.bossUnlocked(G.bossDef('wander')), this.sel, S.garden.objs.length].join('|');
  },
  render() {
    this.hud();
    this.ov.className = 'ov-' + this.tab + (this.tab === 'garden' ? ' hub' : ' pg');
    this[this.tab]();
    this.sig = this.signature();
    Scene.mode = this.tab === 'garden' ? 'hub' : this.tab === 'boss' && G.S.battle ? 'battle' : 'page';
    Scene.page = { inn: 'bg-inn', fuse: 'bg-altar', boss: G.S.battle ? 'bg-battle' : 'bg-journey', draw: 'bg-shrine', shop: 'bg-shop' }[this.tab] || null;
    Scene.props = false;
    this.hud();
  },
  // Page header ribbon: back to the garden on the left, the place name in the middle, extras on the right.
  head(tab, side = '', sub) {
    const P = PAGES[tab];
    return `<header class="phead"><button class="back" data-home><i>◀</i><span>庭へ</span></button>
      <div class="ptitle"><img src="${Assets.src(P.icon)}" alt=""><div><h1>${P.name}</h1><p>${sub == null ? P.sub : sub}</p></div></div>
      <div class="pside">${side}</div></header>`;
  },
  tabs(list, cur, attr) { return `<div class="ptabs">${list.map(([k, n]) => `<button class="${k === cur ? 'on' : ''}" data-${attr}="${k}">${n}</button>`).join('')}</div>`; },

  // ---------- 庭 (hub) ----------
  garden() {
    const S = G.S, wander = G.bossUnlocked(G.bossDef('wander')), m = this.gmode, inv = Object.values(S.garden.inv).reduce((a, b) => a + b, 0), b = this.badges();
    const banner = !m ? '' : m === 'expand'
      ? `<div class="gbanner">広げたい区画をタップ（となりの土地だけ買える）<button class="btn soft" data-act="cancel">やめる</button></div>`
      : `<div class="gbanner">${U.esc(DECOR[m.id].name)} を置く場所をタップ${m.type === 'place' && S.garden.inv[m.id] > 1 ? `（あと${S.garden.inv[m.id]}個）` : ''}<button class="btn soft" data-act="cancel">やめる</button></div>`;
    const nav = [['inn', '宿', 'icon-inn'], ['fuse', '祭壇', 'icon-fuse'], ['draw', 'くじ', 'icon-draw'], ['shop', '店', 'icon-shop']];
    this.ov.innerHTML = `
      <div class="hubtop">
        <span class="plate">灯籠の庭</span><span class="tag fuzei" title="飾りの数だけ上がる。屋台の売上が増える">風情 <b>${G.fuzei()}</b></span>
        ${wander ? `<button class="tag glow" data-act="wander">さまよい影が出現中 ・ あと <span data-until="${S.wander.until}"></span></button>` : ''}
      </div>
      ${m ? banner : `
      <nav class="hubnav">${nav.map(([k, n, ic]) => `<button class="rb" data-nav="${k}"><img src="${Assets.src(ic)}" alt=""><span>${n}</span><i class="dot" style="display:${b[k] ? '' : 'none'}">${b[k]}</i></button>`).join('')}</nav>
      <div class="hubtools">
        <button class="rb sm" data-act="build"><img src="${Assets.src('g-flowers')}" alt=""><span>飾る</span>${inv ? `<i class="dot">${inv}</i>` : ''}</button>
        <button class="rb sm" data-act="expand"><img src="${Assets.src('g-weeds')}" alt=""><span>広げる</span></button>
        <button class="rb sm" data-act="rush"><img src="${Assets.src('cur-gem')}" alt=""><span>早送り</span></button>
      </div>
      <button class="hubgo" data-nav="boss"><img src="${Assets.src('icon-boss')}" alt=""><span>旅立ち</span><i class="dot" style="display:${b.boss ? '' : 'none'}">${b.boss}</i></button>`}`;
    this.ov.onclick = (e) => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'rush') this.modal(`<h3>一斉早送り</h3><p>育っている灯籠をすべて1時間早送りします。</p><div class="row"><button class="btn soft" data-close>やめる</button><button class="btn primary" data-ok>早送り <img class="gem" src="${Assets.src('cur-gem')}">${G.rushAllCost}</button></div>`,
        (root, close) => { root.querySelector('[data-close]').onclick = close; root.querySelector('[data-ok]').onclick = () => { const r = G.rushAll(); this.toast(r === 'none' ? '育っている灯籠がありません' : r ? '灯籠が一斉に燃え上がった！' : '灯珠が足りません'); close(); this.render(); }; });
      if (act === 'wander') this.bossSheet('wander');
      if (act === 'build') this.decorShop();
      if (act === 'expand') { this.gmode = 'expand'; this.render(); }
      if (act === 'cancel') { this.gmode = null; this.render(); }
    };
  },
  gmode: null,
  decorRows() {
    const S = G.S, inv = S.garden.inv;
    const row = (id) => {
      const d = DECOR[id], owned = id === 'lantern' ? S.lanterns.length + (inv.lantern || 0) : G.ownedCount(id), max = id === 'lantern' ? LANTERN_MAX : d.max;
      const price = G.decorPrice(id), lock = S.lv < (d.lv || 1);
      const eff = d.kind === 'lantern' ? '影を育てる' : d.kind ? '収入' : `風情+${d.fuzei}・近くの灯籠 +${Math.round(d.boost * 100)}%`;
      return `<div class="gcard ${lock ? 'lock' : ''}"><img src="${Assets.src(d.img)}"><div class="gb"><b>${U.esc(d.name)}</b><small class="eff">${eff}${d.w ? '・2×2マス' : ''}</small><small>${U.esc(d.desc)}</small><small class="muted">持っている ${owned} / ${max}</small></div>
        <div class="gbtn">${inv[id] ? `<button class="btn soft" data-place="${id}">置く（${inv[id]}）</button>` : ''}
        ${lock ? `<span class="muted">Lv${d.lv}で解放</span>` : owned >= max ? '<span class="muted">上限</span>' : `<button class="btn tiny primary" data-buy="${id}" ${S.coin < price ? 'disabled' : ''}><img class="gem" src="${Assets.src('cur-coin')}">${U.fmt(price)}</button>`}</div></div>`;
    };
    const groups = [['灯籠', ['lantern']], ['飾り（近くの灯籠が早く育つ）', ['stonelantern', 'bamboo', 'flowers', 'pine', 'lights', 'pond', 'torii']], ['稼ぐ', ['stall', 'marsh']]];
    return `<p class="hint">買ったら庭のマスに置く。飾りは隣り合う灯籠（まわり8マス）を早く育てる。合計は最大${Math.round(BOOST_CAP * 100)}%。</p>
      ${groups.map(([h, ids]) => `<h4>${h}</h4><div class="glist">${ids.map(row).join('')}</div>`).join('')}`;
  },
  // Buy/place handlers shared by the hub popup and the shop page; placing always happens in the garden.
  bindDecor(root, close) {
    const toGarden = (id) => { if (close) close(); this.go('garden', { then: () => { this.gmode = { type: 'place', id }; this.render(); } }); };
    root.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => {
      const id = b.dataset.buy, r = G.buyDecor(id);
      if (r !== 'ok') return this.toast({ coin: '灯銭が足りません', max: 'これ以上持てません', lv: 'まだ買えません' }[r]);
      this.toast(`${DECOR[id].name}を買った。置く場所をタップ`); toGarden(id);
    });
    root.querySelectorAll('[data-place]').forEach((b) => b.onclick = () => toGarden(b.dataset.place));
  },
  decorShop() { this.sheet(`<h3>庭の飾り</h3>${this.decorRows()}`, (root, close) => this.bindDecor(root, close)); },
  placeAt(x, y) {
    const m = this.gmode; if (!m || !m.type) return;
    if (m.type === 'place') {
      if (!G.place(m.id, x, y)) return;
      if (!(G.S.garden.inv[m.id] > 0)) this.gmode = null;
    } else if (m.type === 'move') { if (!G.moveObj(m.uid, x, y)) return; this.gmode = null; }
    World.burst(World.mx || 0, World.my || 0, '#ffd88a', 10);
    G.save(); this.render();
  },
  buyPlot(x, y) {
    const r = G.openPlot(x, y);
    if (r === 'coin') return this.toast('灯銭が足りません');
    if (r === 'ok') { World.burst(World.mx || 0, World.my || 0, '#c6ff7a', 14); this.toast('庭が広がった'); G.save(); this.render(); }
  },
  collect(uid, at) {
    const r = G.collect(uid); if (!r) return;
    World.burst(at.x, at.y, r.coin ? '#ffd166' : '#c6ff7a', 12);
    this.toast(r.coin ? `屋台の売上 <b>${r.coin}</b> 灯銭` : '蛍が灯火を落とした：' + Object.entries(r.items).map(([k, n]) => `${this.itemIcon(k, 14)}×${n}`).join(' '));
    G.save(); this.hud();
  },
  decorSheet(uid) {
    const o = G.S.garden.objs.find((q) => q.uid === uid); if (!o) return;
    const d = DECOR[o.id], n = G.pending(o);
    const info = d.kind === 'stall' ? `<p>次の売上まで <span data-until="${o.t0 + G.dur(d.every * 60000) * (n + 1)}"></span>（いま1回 ${G.stallYield()} 灯銭）</p>`
      : d.kind === 'marsh' ? `<p>次の灯火まで <span data-until="${o.t0 + G.dur(d.every * 60000) * (n + 1)}"></span></p>`
      : `<p>風情 +${d.fuzei}・まわり8マスの灯籠が ${Math.round(d.boost * 100)}% 早く育つ</p>`;
    this.sheet(`<div class="hero-row"><img class="dimg" src="${Assets.src(d.img)}"><div><h3>${U.esc(d.name)}</h3><p class="muted">${U.esc(d.desc)}</p>${info}
      <div class="row"><button class="btn soft" data-move>移動</button><button class="btn soft" data-store>しまう</button></div></div></div>`,
    (root, close) => {
      root.querySelector('[data-move]').onclick = () => { close(); this.gmode = { type: 'move', id: o.id, uid }; this.render(); };
      root.querySelector('[data-store]').onclick = () => { G.storeObj(uid); close(); G.save(); this.render(); this.toast('しまった（飾り屋の「置く」から戻せる）'); };
    });
  },
  tapLantern(i, geo) {
    const L = G.S.lanterns[i];
    if (!L.seed) return this.wickSheet(i);
    if (!G.ready(L)) return this.lanternSheet(i);
    const r = G.harvest(i);
    if (r === 'full') return this.toast('宿がいっぱいです。影を手放すか、部屋を増やしてください');
    if (r) { World.jumpOut(r, geo); setTimeout(() => this.reveal(r, '影を迎えた！'), 650); this.render(); }
  },
  wickSheet(i) {
    const wicks = Object.keys(G.S.items).filter((k) => k.startsWith('seed:'));
    const lo = G.S.garden.objs.find((q) => q.id === 'lantern' && q.li === i), boost = Math.round(G.boostAt(i) * 100);
    this.sheet(`<div class="row between"><h3>どの灯芯をともす？</h3><span class="row">${boost ? `<span class="chip">飾りの力 +${boost}%</span>` : ''}<button class="btn soft sm" data-move>移動</button><button class="btn soft sm" data-store>しまう</button></span></div>
      ${wicks.length ? `<div class="cards">${wicks.map((k) => { const sp = species(k.slice(5).split('@')[0]); return `<button class="pick" data-k="${k}">${this.ucv({ species: sp.id, tier: 0 }, 76)}<b>${U.esc(sp.name)}</b><small>${k.includes('@') ? '上灯芯 ・ ' : ''}${RARITY_LABEL[sp.rarity]}</small><small class="muted">${U.fmtTime(G.dur(sp.growMs) / (1 + G.boostAt(i)))} ・ ×${G.count(k)}</small></button>`; }).join('')}</div>`
        : '<p class="muted">灯芯がありません。店の灯芯屋で買うか、ボスから手に入れよう。</p><button class="btn primary" data-shop>灯芯屋へ</button>'}`,
    (root, close) => {
      root.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { G.plant(i, b.dataset.k); close(); this.render(); });
      root.querySelector('[data-move]').onclick = () => { close(); this.gmode = { type: 'move', id: 'lantern', uid: lo.uid }; this.render(); };
      root.querySelector('[data-store]').onclick = () => { G.storeObj(lo.uid); close(); G.save(); this.render(); };
      const s = root.querySelector('[data-shop]'); if (s) s.onclick = () => { close(); this.shopTab = 'wick'; this.go('shop'); };
    });
  },
  lanternSheet(i) {
    const L = G.S.lanterns[i], sp = species(L.seed);
    this.sheet(`<div class="hero-row">${this.ucv({ species: L.seed, tier: 0 }, 110)}<div>
      <h3>${U.esc(sp.name)} が育っている</h3><p>${COLORS[sp.color].name} ・ ${LINEAGES[sp.lineage].name} ${RARITY_LABEL[sp.rarity]}</p>
      <p class="big">あと <span data-until="${L.plantedAt + L.growMs}"></span></p>
      <button class="btn soft" data-rush>全部の灯籠を1時間早送り <img class="gem" src="${Assets.src('cur-gem')}">${G.rushAllCost}</button>
      ${sp.rarity >= 4 ? '<p class="hint">珍しい影ほど、早送りが効きにくい。</p>' : ''}</div></div>`,
    (root, close) => root.querySelector('[data-rush]').onclick = () => { const r = G.rushAll(); this.toast(r ? '灯籠が一斉に燃え上がった！' : '灯珠が足りません'); close(); this.render(); });
  },
  reveal(u, title) {
    const sp = species(u.species);
    this.modal(`<div class="reveal"><div class="rays"></div><h3>${title}</h3>${this.ucv(u, 230)}<div class="big">${this.unitLabel(u)}</div>
      ${u.shiny ? '<div class="shiny">✦ 色違い！ ✦</div>' : ''}<div class="muted">${COLORS[sp.color].name} ・ ${LINEAGES[sp.lineage].name} ${RARITY_LABEL[sp.rarity]}</div>
      <button class="btn primary" data-close>OK</button></div>`, (root, close) => root.querySelector('[data-close]').onclick = close);
  },

  // ---------- 宿: rooms ----------
  inn() {
    const S = G.S, per = innerWidth < 700 ? 6 : 10;
    let units = [...S.units].sort((a, b) => (S.deck.includes(b.id) - S.deck.includes(a.id)) || species(b.species).rarity - species(a.species).rarity || b.tier - a.tier);
    if (this.innFilter === 'deck') units = units.filter((u) => S.deck.includes(u.id));
    const slots = this.innFilter === 'deck' ? units.length : Math.max(units.length, S.roomCap);
    const pages = Math.max(1, Math.ceil(slots / per)); this.innPage = U.clamp(this.innPage, 0, pages - 1);
    const cells = [];
    for (let i = this.innPage * per; i < Math.min(slots, (this.innPage + 1) * per); i++) {
      const u = units[i];
      if (!u) { cells.push(`<div class="room empty"><div class="rimg"></div><div class="rname">空き部屋</div></div>`); continue; }
      const asleep = !u.fusing && ((parseInt(String(u.id).slice(-3), 36) || 0) + Math.floor(Date.now() / 45000)) % 3 === 0;
      cells.push(`<button class="room ${S.deck.includes(u.id) ? 'deck' : ''}" data-u="${u.id}"><div class="rimg"></div>
        ${this.ucv(u, 104, asleep ? 'data-frame="7"' : '')}${asleep ? '<i class="zz">z z</i>' : ''}
        <div class="marks">${S.deck.includes(u.id) ? '<b class="mk deck">出陣</b>' : ''}${u.charm ? `<img src="${Assets.src('item-charm')}">` : ''}${u.shiny ? '<b class="mk shiny">色違い</b>' : ''}${u.fusing ? '<b class="mk fz">合成中</b>' : ''}</div>
        <div class="rname">${this.unitLabel(u)}</div></button>`);
    }
    const side = `<span class="tag">部屋 ${S.units.length}/${S.roomCap}</span><span class="tag">出陣 ${S.deck.length}/${S.deckCap}</span><span class="tag">${this.itemIcon('charm', 16)} ×${G.count('charm')}</span>`;
    this.ov.innerHTML = `${this.head('inn', side)}
      <main class="panel inn">
        <div class="ptool">${this.tabs([['all', 'すべて'], ['deck', '出陣する影']], this.innFilter, 'filter')}
          ${S.roomCap < 40 ? `<button class="btn soft sm" data-act="rooms">部屋を増やす +5 <img class="gem" src="${Assets.src('cur-gem')}">50</button>` : ''}</div>
        ${S.units.length ? `<div class="rooms">${cells.join('')}</div>` : '<div class="empty-msg">まだ影が泊まっていません。庭の灯籠で育てよう。<button class="btn primary" data-home>庭へ</button></div>'}
        ${pages > 1 ? `<div class="pager"><button class="btn soft" data-pg="-1" ${this.innPage ? '' : 'disabled'}>◀</button><span>${this.innPage + 1} / ${pages}</span><button class="btn soft" data-pg="1" ${this.innPage < pages - 1 ? '' : 'disabled'}>▶</button></div>` : ''}
      </main>`;
    this.ov.onclick = (e) => {
      const r = e.target.closest('[data-u]'); if (r) return this.unitSheet(r.dataset.u);
      const f = e.target.closest('[data-filter]'); if (f) { this.innFilter = f.dataset.filter; this.innPage = 0; return this.render(); }
      const p = e.target.closest('[data-pg]'); if (p) { this.innPage += Number(p.dataset.pg); return this.render(); }
      const a = e.target.closest('[data-act="rooms"]'); if (a) { const res = G.buyGemItem('rooms'); this.toast(res === true ? '宿が広くなった' : '灯珠が足りません'); this.render(); }
    };
  },
  unitSheet(id) {
    const u = G.unit(id); if (!u) return;
    const sp = species(u.species), S = G.S, inDeck = S.deck.includes(id);
    this.sheet(`<div class="hero-row">${this.ucv(u, 170)}<div>
      <h3 class="big">${this.unitLabel(u)}</h3>
      <p>${COLORS[sp.color].name} ・ ${LINEAGES[sp.lineage].name} ${RARITY_LABEL[sp.rarity]}${u.shiny ? ' ・ <span class="shiny">色違い</span>' : ''}</p>
      <p class="hint">強さは誰にも分からない。ボスのゲージの減り方で見極めよう。</p>
      ${u.fusing ? `<p>合成中 ・ あと <span data-until="${u.fusing.endsAt}"></span></p>` : ''}
      <div class="actions">
        <button class="btn ${inDeck ? '' : 'primary'}" data-a="deck" ${u.fusing ? 'disabled' : ''}>${inDeck ? 'デッキから外す' : 'デッキに入れる'}</button>
        <button class="btn" data-a="charm">${this.itemIcon('charm', 16)} ${u.charm ? '札を外す' : `札を付ける（${G.count('charm')}）`}</button>
        <button class="btn" data-a="fuse" ${u.tier >= 4 || u.fusing ? 'disabled' : ''}>祭壇で合成</button>
        <button class="btn ghost danger" data-a="release" ${u.fusing ? 'disabled' : ''}>手放す（灯銭 ${5 * sp.rarity * (u.tier + 1)}）</button>
      </div></div></div>`, (root, close) => root.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
      const act = b.dataset.a;
      if (act === 'deck' && !G.toggleDeck(id)) return this.toast('デッキがいっぱいです');
      if (act === 'charm' && !G.toggleCharm(id)) return this.toast('身代わり札がありません');
      if (act === 'fuse') { this.sel = id; close(); this.go('fuse'); return; }
      if (act === 'release') { if (!confirm(`${sp.name} を手放しますか？`)) return; G.release(id); close(); this.render(); return; }
      this.render(); this.unitSheet(id);
    }));
  },

  // ---------- 合成（祭壇） ----------
  fuse() {
    const S = G.S, u = this.sel && G.unit(this.sel);
    const fires = [...BASE_COLORS, 'moon', 'azure'].filter((c) => BASE_COLORS.includes(c) || G.count('fire:' + c)).map((c) => `<span class="tag">${this.fireIcon(c, 15)} ${G.count('fire:' + c)}</span>`).join('');
    const fusing = S.units.filter((x) => x.fusing);
    const chk = u && u.tier < 4 ? G.fusionCheck(u) : null;
    const cand = S.units.filter((x) => !x.fusing && x.tier < 4);
    this.ov.innerHTML = `
      ${this.head('fuse', `<span class="fires">${fires}</span>`)}
      ${fusing.length ? `<div class="fqueue">${fusing.map((x) => `<div class="fusing">${this.ucv({ species: x.species, tier: x.tier + 1, shiny: x.shiny }, 42)}<span>${U.esc(species(x.species).name)}<br><small>あと <span data-until="${x.fusing.endsAt}"></span></small></span><button class="btn tiny soft" data-finish="${x.id}">即完了 <img class="gem" src="${Assets.src('cur-gem')}">${G.fuseFinishCost(x)}</button></div>`).join('')}</div>` : ''}
      <div class="bottom fuseb">
        ${chk ? `<button class="btn primary big pour" data-act="start" ${chk.ok ? '' : 'disabled'}>${chk.ok ? '灯を注ぐ' : '灯火が足りない'} ・ ${U.fmtTime(G.dur(fusionMs(u)))}</button>` : ''}
        <div class="carousel panel">${cand.map((x) => `<button class="chipu ${x.id === this.sel ? 'sel' : ''}" data-pick="${x.id}">${this.ucv(x, 58)}<small>${U.esc(species(x.species).name)}</small>${this.tierTag(x.tier)}</button>`).join('') || '<span class="muted">合成できる影がいません</span>'}</div>
      </div>`;
    this.ov.onclick = (e) => {
      const p = e.target.closest('[data-pick]'); if (p) { this.sel = p.dataset.pick; this.render(); return; }
      const f = e.target.closest('[data-finish]'); if (f) { if (!G.fuseFinish(f.dataset.finish)) this.toast('灯珠が足りません'); else this.onEvents(G.tick()); this.render(); return; }
      const a = e.target.closest('[data-act="start"]');
      if (a) {
        const id = this.sel;
        World.pour = { t0: performance.now() / 1000 };
        setTimeout(() => { if (G.fuse(id)) { this.toast('合成を始めた。完成まで待とう'); const n = G.S.units.find((x) => !x.fusing && x.tier < 4); this.sel = n ? n.id : null; this.render(); } }, 1300);
      }
    };
  },

  // ---------- ボス ----------
  boss() { return G.S.battle ? this.battleView() : this.journeyView(); },
  journeyView() {
    this.ov.innerHTML = this.head('boss');
    this.ov.onclick = null;
  },
  bossSheet(id) {
    const b = G.bossDef(id), ok = G.bossUnlocked(b), st = G.bossState(id), S = G.S;
    const lock = S.lv < b.reqLv ? `Lv${b.reqLv}で解放` : b.kind === 'wander' ? '今は出現していない' : '前のボスを倒すと解放';
    this.sheet(`<div class="hero-row">${this.bcv(id, 170)}<div>
      <h3 class="big">${U.esc(b.name)} ${b.leveled ? `<span class="blv">Lv${st.lv}</span>` : ''}</h3>
      <p>制限時間 <b>${U.fmtTime(G.dur(b.limitMin * 60000))}</b> ・ 弱点 ${this.weakText(b)}</p>
      <p class="drops">${[...new Set(b.drops.map((d) => d.k))].map((k) => `<span class="tag">${this.itemIcon(k, 14)} ${U.esc(itemName(k))}</span>`).join('')}</p>
      <p class="hint">報酬は倒したときにまとめて抽選（確率は非公開）。時間切れは経験値だけ。撤退すると報酬なし。</p>
      ${S.battle ? '<p class="warn">別のボスと戦闘中です</p>' : ok ? `<p class="hint">挑むと、倒すか時間切れになるまで他のボスには挑めません。身代わり札は先に付けておこう。</p><button class="btn primary big" data-go>挑む</button>` : `<p class="muted">🔒 ${lock}</p>`}
      ${st.kills ? `<p class="muted">討伐 ${st.kills}回</p>` : ''}</div></div>`,
    (root, close) => { const g = root.querySelector('[data-go]'); if (g) g.onclick = () => { const r = G.startBattle(id); close(); if (r === 'ok') { this.dispRatio = 1; this.dispTarget = null; this.anims = []; this.parts = []; if (this.tab === 'boss') this.render(); else this.go('boss'); } }; });
  },
  battleView() {
    const S = G.S, B = S.battle, b = G.bossDef(B.bossId);
    const pool = this.showAll ? S.units.filter((u) => !u.fusing) : S.deck.map((id) => G.unit(id)).filter((u) => u && !u.fusing);
    this.ov.innerHTML = `
      <button class="back float" data-home><i>◀</i><span>庭へ</span></button>
      <div class="bhead"><div class="bname">${U.esc(b.name)} ${B.lv ? `<span class="blv">Lv${B.lv}</span>` : ''}</div>
        <div class="gauge"><i id="hpbar"></i></div>
        <div class="bmeta">残り <b data-until="${B.endsAt}"></b> ・ 弱点 ${this.weakText(b)}</div></div>
      ${B.over ? `<div class="over"><div class="big">${B.over === 'kill' ? '討伐成功！' : '時間切れ…'}</div><button class="btn primary big" data-act="end">結果を見る</button></div>` : ''}
      <div class="bctl">
        ${G.canExtend() ? `<button class="btn soft gold" data-act="extend">⏳ 時間延長 +${[10, 5][B.ext]}% <img class="gem" src="${Assets.src('cur-gem')}">${G.extendCost()}</button>` : ''}
        <button class="btn soft" data-act="all">${this.showAll ? 'デッキだけ' : '宿の影も出す'}</button>
        <button class="btn soft danger" data-act="retreat">撤退</button></div>
      <div class="tray">${pool.map((u) => `<button class="dcard" data-charge="${u.id}">${this.ucv(u, 64)}<span>${U.esc(species(u.species).name)}</span>${u.charm ? `<img class="ch" src="${Assets.src('item-charm')}">` : ''}</button>`).join('') || '<p class="muted">突撃できる影がいない…（宿の影も出す／庭で育てる）</p>'}</div>`;
    this.ov.onclick = (e) => {
      const c = e.target.closest('[data-charge]'); if (c) { this.doCharge(c.dataset.charge, c); return; }
      const a = e.target.closest('[data-act]'); if (!a) return;
      if (a.dataset.act === 'all') { this.showAll = !this.showAll; this.render(); }
      if (a.dataset.act === 'extend') { this.toast(G.extend() ? '制限時間が延びた！' : '灯珠が足りません'); this.render(); }
      if (a.dataset.act === 'retreat' && confirm('撤退しますか？ この戦いの報酬はすべて失われます。')) { this.results(G.endBattle('retreat')); this.render(); }
      if (a.dataset.act === 'end') { this.results(G.endBattle(G.S.battle.over)); this.render(); }
    };
  },
  doCharge(id, el) {
    if (this.busy.has(id)) return;
    const u = G.unit(id); if (!u) return;
    const snap = { ...u }, r = G.charge(id); if (!r) return;
    this.busy.add(id); el.classList.add('gone');
    this.anims.push({ u: snap, r, t0: performance.now() / 1000, hitDone: false });
  },
  results(res) {
    if (!res) return;
    const title = { kill: '討伐成功！', timeout: '時間切れ', retreat: '撤退' }[res.reason];
    const body = res.reason === 'retreat' ? '<p>撤退したため、報酬はありません。</p>'
      : res.reason === 'timeout' && !res.xp ? '<p>一度も突撃しなかったため、報酬はありません。</p>'
      : `<div class="loot">${res.items.map(([k, n]) => `<div class="li">${this.itemIcon(k, 20)} ${U.esc(itemName(k))} ×${n}</div>`).join('')}
         ${res.coin ? `<div class="li"><img class="ii" src="${Assets.src('cur-coin')}"> 灯銭 ${res.coin}</div>` : ''}${res.fuku ? `<div class="li"><img class="ii" src="${Assets.src('cur-fuku')}"> 福灯 ${res.fuku}</div>` : ''}<div class="li">経験値 ${res.xp}</div></div>
         ${res.levelUp ? `<p class="gold">レベルアップ！ Lv${G.S.lv}</p>` : ''}${res.reason === 'kill' && res.lv ? `<p class="muted">${U.esc(res.boss)} は Lv${res.lv + 1} になった。</p>` : ''}`;
    this.modal(`<div class="reveal"><h3>${title}</h3><p class="muted">${U.esc(res.boss)}</p>${body}<button class="btn primary" data-close>OK</button></div>`,
      (root, close) => root.querySelector('[data-close]').onclick = close);
  },
  drawBattle(x, w, h, t, dt) {
    const B = G.S.battle; if (!B) return;
    const bs = Math.min(h * 0.6, w * 0.46), bx = w * (w < 700 ? 0.6 : 0.66), by = h * 0.46;
    this.bossHit = Math.max(0, this.bossHit - dt * 4);
    Art.drawBoss(x, bx, by, bs, B.bossId, t, { hit: this.bossHit, alpha: B.over === 'kill' && !this.anims.length ? 0.15 : 1 });
    const sx = w * 0.18, sy = h * 0.66, ix = bx - bs * 0.28, iy = by + bs * 0.08;
    for (const A of this.anims) {
      const e = t - A.t0, us = Math.min(110, h * 0.17), glow = Art.glowOf(species(A.u.species).color, t, A.u.shiny);
      if (e < 0.18) { Art.drawUnit(x, sx - e * 60, sy, us, A.u, t); continue; }
      if (e < 0.46) {
        const p = (e - 0.18) / 0.28, ease = p * p, arc = (q) => Math.sin(q * Math.PI) * h * 0.12;
        x.globalCompositeOperation = 'lighter';
        for (let k = 1; k <= 6; k++) {
          const q = Math.max(0, ease - k * 0.05);
          x.globalAlpha = 0.16 * (1 - k / 7) * (A.u.tier + 1) / 3;
          Art.drawUnit(x, U.lerp(sx - 11, ix, q), U.lerp(sy, iy, q) - arc(Math.max(0, p - k * 0.05)), us, A.u, t, { pose: 'charge', noFx: true });
        }
        x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
        Art.drawUnit(x, U.lerp(sx - 11, ix, ease), U.lerp(sy, iy, ease) - arc(p), us, A.u, t, { pose: 'charge' });
        continue;
      }
      if (!A.hitDone) {
        A.hitDone = true; this.bossHit = 1; this.dispTarget = A.r.ratio;
        World.burst(ix, iy, glow, 26 + A.u.tier * 10, A.r.weak);
        if (A.r.fate === 'dead') this.shards(ix, iy, us);
        this.floatText(ix, iy - us * 0.6, A.r.killed ? 'とどめ！' : A.r.weak ? '弱点！' : '', A.r.weak ? '#ffd43a' : '#fff');
        if (A.r.fate === 'saved') this.floatText(ix, iy - us * 0.15, '身代わり札が身代わりに！', '#ffb36b');
        if (A.r.fate === 'survived') this.floatText(ix, iy - us * 0.15, '生還！', '#9effa8');
      }
      const p2 = (e - 0.46) / 0.6;
      if (A.r.fate !== 'dead' && p2 < 1) Art.drawUnit(x, U.lerp(ix, sx, p2), U.lerp(iy, sy, p2) - Math.sin(p2 * Math.PI) * h * 0.2, us, A.u, t, { alpha: 1 - p2 * 0.7 });
      if (p2 >= 1) A.done = true;
    }
    if (this.anims.some((A) => A.done)) {
      this.anims = this.anims.filter((A) => { if (A.done) this.busy.delete(A.u.id); return !A.done; });
      if (!this.anims.length) this.render();
    }
    for (const P of this.parts) {
      P.life -= dt; P.x += P.vx * dt; P.y += P.vy * dt; P.vy += (P.g || 0) * dt;
      const a = Math.max(0, P.life / P.max);
      if (P.text) { x.globalAlpha = a; x.font = `700 ${P.size}px 'Hiragino Mincho ProN','Noto Serif JP',serif`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = '#000'; x.strokeText(P.text, P.x, P.y); x.fillStyle = P.col; x.fillText(P.text, P.x, P.y); x.globalAlpha = 1; continue; }
      x.fillStyle = `rgba(8,8,16,${a})`; x.save(); x.translate(P.x, P.y); x.rotate(P.rot += P.vr * dt); x.fillRect(-P.size / 2, -P.size / 2, P.size, P.size * 0.6); x.restore();
    }
    this.parts = this.parts.filter((P) => P.life > 0);
    if (this.dispTarget == null) this.dispTarget = B.hp / B.maxHp;
    this.dispRatio += (this.dispTarget - this.dispRatio) * Math.min(1, dt * 6);
    const bar = document.getElementById('hpbar');
    if (bar) { bar.style.width = (this.dispRatio * 100) + '%'; bar.className = this.dispRatio < 0.3 ? 'low' : this.dispRatio < 0.6 ? 'mid' : ''; }
  },
  shards(x, y, s) { for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2, v = U.rand(60, 260); this.parts.push({ x, y, vx: Math.cos(a) * v - 80, vy: Math.sin(a) * v - 120, g: 700, life: U.rand(0.5, 1.1), max: 1.1, size: U.rand(4, s * 0.14), rot: 0, vr: U.rand(-12, 12) }); } },
  floatText(x, y, text, col) { if (text) this.parts.push({ x, y, vx: 0, vy: -50, life: 1.3, max: 1.3, text, col, size: 26 }); },

  // ---------- くじ ----------
  draw() {
    const S = G.S, k = this.drawKind, paid = k === 'paid', cur = paid ? 'cur-gem' : 'cur-fuku', ic = `<img class="gem" src="${Assets.src(cur)}">`;
    const banners = [['paid', '灯珠くじ', '銀月・蒼炎・りゅうの灯芯'], ['free', '福灯くじ', 'ボス討伐やログインでもらう福灯で']];
    this.ov.innerHTML = `${this.head('draw')}
      <main class="gacha">
        <div class="glist2">${banners.map(([id, n, d]) => `<button class="gtab ${id === k ? 'on' : ''}" data-kind="${id}"><img src="${Assets.src(id === 'paid' ? 'cur-gem' : 'cur-fuku')}"><span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>
        <section class="panel gmain ${paid ? 'paid' : 'free'}">
          <div class="gban"><img class="glant ${World.pull ? 'shake' : ''}" src="${Assets.src('prop-shrine-lantern')}" alt="">
            <div class="gbtxt"><h2>${paid ? '灯珠くじ' : '福灯くじ'}</h2><p>${paid ? '銀月・蒼炎・りゅうの灯芯が出る。100回で好きなSSRと交換できる' : 'ボス討伐やログインでもらう福灯で引ける無料くじ'}</p>
              ${paid ? `<div class="pity"><i style="width:${Math.min(100, S.pity / DRAWS.paid.pity * 100)}%"></i><span>天井 ${S.pity}/${DRAWS.paid.pity}</span></div>${S.pity >= DRAWS.paid.pity ? '<button class="btn gold" data-act="pity">天井交換</button>' : ''}` : `<p class="muted">所持 福灯 ${S.fuku}</p>`}</div></div>
          <div class="gbtns">
            <button class="btn primary big" data-d="${k}" data-n="1">1回 ${ic}${paid ? DRAWS.paid.cost : 1}</button>
            <button class="btn primary big" data-d="${k}" data-n="10" ${!paid && S.fuku < 10 ? 'disabled' : ''}>10回 ${ic}${paid ? DRAWS.paid.cost10 : 10}</button>
          </div>
          <div class="glinks"><button class="link" data-rates="${k}">提供割合</button>${paid ? '<button class="link" data-legal>特定商取引法に基づく表記</button><button class="link" data-legal>資金決済法に基づく表示</button>' : ''}</div>
        </section>
      </main>`;
    this.ov.onclick = (e) => {
      const kd = e.target.closest('[data-kind]'); if (kd) { this.drawKind = kd.dataset.kind; return this.render(); }
      const d = e.target.closest('[data-d]');
      if (d) { if (World.pull) return; const r = G.draw(d.dataset.d, Number(d.dataset.n)); if (!r) this.toast(d.dataset.d === 'paid' ? '灯珠が足りません' : '福灯が足りません'); else World.startPull(r); this.render(); return; }
      const rt = e.target.closest('[data-rates]'); if (rt) return this.ratesSheet(rt.dataset.rates);
      if (e.target.closest('[data-legal]')) return this.sheet(`<h3>表記</h3>${this.legalHtml()}`);
      if (e.target.closest('[data-act="pity"]')) {
        const pool = drawPool();
        this.sheet(`<h3>天井交換（SSRから1つ）</h3><div class="cards">${pool.SSR.map((q) => `<button class="pick" data-k="${q}">${this.ucv({ species: q.slice(5), tier: 2 }, 64)}<b>${U.esc(itemName(q))}</b></button>`).join('')}</div>`,
          (root, close) => root.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { G.pityExchange(b.dataset.k); close(); this.toast(itemName(b.dataset.k) + ' を手に入れた'); this.render(); }));
      }
    };
  },
  ratesSheet(kind) {
    const pool = drawPool(), rates = DRAWS[kind].rates;
    this.sheet(`<h3>${DRAWS[kind].name} 提供割合</h3><p class="hint">すべての中身と、1回あたりの出現確率です。</p>
      <table class="rates">${Object.entries(rates).map(([tier, r]) => `<tr class="th"><td>${tier}</td><td>${r}%</td></tr>` + pool[tier].map((k) => `<tr><td>${U.esc(itemName(k.replace(/\*\d+$/, '')))}${/\*(\d+)$/.test(k) ? ' ×' + k.split('*')[1] : ''}</td><td>${(r / pool[tier].length).toFixed(3)}%</td></tr>`).join('')).join('')}</table>
      ${kind === 'paid' ? `<p class="hint">${DRAWS.paid.pity}回引くと、SSRの中から好きなものを1つ選んで交換できます。</p>` : ''}`);
  },
  drawResults(list) {
    this.modal(`<h3>くじの結果</h3><div class="draws">${list.map((r, i) => {
      const sp = r.k.startsWith('seed:') ? species(r.k.slice(5)) : null;
      return `<div class="dr ${r.tier}" style="animation-delay:${i * 0.08}s"><b>${r.tier}</b>${sp ? this.ucv({ species: sp.id, tier: r.tier === 'SSR' ? 2 : 0 }, 60) : `<div class="ico">${this.itemIcon(r.k, 40)}</div>`}<span>${U.esc(itemName(r.k))}${r.q > 1 ? ' ×' + r.q : ''}</span></div>`;
    }).join('')}</div><button class="btn primary" data-close>OK</button>`, (root, close) => root.querySelector('[data-close]').onclick = close);
  },

  // ---------- 店 ----------
  legalHtml() {
    return `<details open><summary>特定商取引法に基づく表記（デモ）</summary><p>販売事業者・所在地・連絡先などは、本番公開時に記載します。デモ版では実際の販売は行いません。</p></details>
      <details><summary>資金決済法に基づく表示（デモ）</summary><p>灯珠は前払式支払手段にあたります。発行者・支払可能金額・有効期限・苦情窓口などは本番公開時に記載します。</p></details>
      <details><summary>利用規約の要点</summary><p>アカウント・影・アイテムを現金や他サービスの通貨と交換すること（RMT）は禁止です。有償で購入したアイテムは他のプレイヤーに譲渡できません。</p></details>`;
  },
  shop() {
    const S = G.S, gem = `<img class="gem" src="${Assets.src('cur-gem')}">`, tab = this.shopTab;
    const body = {
      wick: `<p class="hint">店に並ぶのは、ありふれた灯芯だけ。レベルが上がると品ぞろえが増える。</p>
        <div class="cards">${SHOP.map((it, i) => { const k = it.k + (it.quality ? '@q' : ''), lock = S.lv < it.lv; return `<div class="pick ${lock ? 'locked' : ''}">${this.ucv({ species: it.k.slice(5), tier: 0 }, 72)}<b>${U.esc(itemName(k))}</b><small class="muted">所持 ${G.count(k)}</small>${lock ? `<small>🔒 Lv${it.lv}</small>` : `<button class="btn tiny primary" data-shop="${i}"><img class="gem" src="${Assets.src('cur-coin')}">${it.price}</button>`}</div>`; }).join('')}</div>`,
      decor: this.decorRows(),
      items: `<div class="cards wide">${GEM_ITEMS.map((it) => `<div class="pick"><b>${it.name}</b><small class="muted">${it.desc}</small><button class="btn tiny primary" data-gi="${it.id}">${gem}${it.gems}</button></div>`).join('')}</div>`,
      gems: `<p class="demo">デモ決済 ・ 実際には請求されません</p><div class="cards wide">${GEM_PACKS.map((p) => `<div class="pick pack"><img src="${Assets.src('cur-gem')}" class="packimg"><b>灯珠 ${p.gems}個</b><button class="btn tiny gold" data-pack="${p.id}">¥${U.fmt(p.yen)}</button></div>`).join('')}</div>
        <p class="hint">有償灯珠 ${S.gemPaid} ／ 無償灯珠 ${S.gemFree}（無償から先に使われます） ・ 今月のご利用額 ¥${U.fmt(Pay.spentThisMonth(S))}${S.ageBracket && S.ageBracket !== 'adult' ? ` ／ 上限 ¥${U.fmt(AGE_CAPS[S.ageBracket])}` : ''}</p>`,
      legal: `<div class="legal">${this.legalHtml()}<button class="btn tiny ghost" data-act="reset">セーブを消して最初から</button></div>`,
    }[tab];
    this.ov.innerHTML = `${this.head('shop')}
      <main class="panel shop">${this.tabs([['wick', '灯芯'], ['decor', '庭の飾り'], ['items', '灯珠の品'], ['gems', '灯珠'], ['legal', '表記']], tab, 'stab')}<div class="pbody">${body}</div></main>`;
    if (tab === 'decor') this.bindDecor(this.ov);
    this.ov.onclick = async (e) => {
      const st = e.target.closest('[data-stab]'); if (st) { this.shopTab = st.dataset.stab; return this.render(); }
      const s = e.target.closest('[data-shop]'); if (s) { this.toast(G.buyShop(Number(s.dataset.shop)) ? '灯芯を買った' : '灯銭が足りません'); this.render(); return; }
      const gi = e.target.closest('[data-gi]'); if (gi) { const r = G.buyGemItem(gi.dataset.gi); this.toast(r === true ? '購入しました' : r === 'max' ? 'これ以上増やせません' : '灯珠が足りません'); this.render(); return; }
      const p = e.target.closest('[data-pack]'); if (p) { await Pay.buyPack(G.S, GEM_PACKS.find((x) => x.id === p.dataset.pack)); G.save(); this.render(); return; }
      if (e.target.closest('[data-act="reset"]') && confirm('本当に最初からやり直しますか？')) G.reset();
    };
  },

  // ---------- per-frame ----------
  paint(t) {
    const dpr = Scene.dpr;
    document.querySelectorAll('canvas.ucv').forEach((cv) => {
      const size = Number(cv.dataset.size);
      if (cv.width !== Math.round(size * dpr)) { cv.width = cv.height = Math.round(size * dpr); }
      const x = cv.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, size, size);
      if (cv.dataset.boss) { Art.drawBoss(x, size / 2, size * 0.48, size * 0.7, cv.dataset.boss, t); return; }
      const u = cv.dataset.uid ? G.unit(cv.dataset.uid) : { species: cv.dataset.sp, tier: Number(cv.dataset.tier), shiny: !!cv.dataset.shiny };
      if (u) Art.drawUnit(x, size / 2, size * 0.5, size * 0.66, u, t, { slot: 1, frame: cv.dataset.frame ? Number(cv.dataset.frame) : undefined });
    });
    document.querySelectorAll('[data-until]').forEach((el) => { el.textContent = U.fmtTime(Number(el.dataset.until) - G.now()); });
  },
  onEvents(ev) {
    for (const e of ev) {
      if (e.type === 'fused') this.reveal(e.unit, `${TIERS[e.unit.tier].name}に昇華！`);
      if (e.type === 'login') this.toast('ログインボーナス：福灯 +1');
      if (e.type === 'wander') this.toast('さまよい影が現れた！');
    }
  },
};

// Horizontal strips: mouse wheel scrolls sideways, and mouse drag scrolls (no scrollbar needed).
document.addEventListener('wheel', (e) => {
  const el = e.target.closest('.carousel, .tray');
  if (el && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
(() => {
  let drag = null;
  document.addEventListener('pointerdown', (e) => { const el = e.target.closest('.carousel, .tray'); if (el && e.pointerType === 'mouse') drag = { el, x: e.clientX, left: el.scrollLeft, moved: false }; });
  document.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 5) drag.moved = true; drag.el.scrollLeft = drag.left - dx; });
  document.addEventListener('pointerup', () => { if (drag && drag.moved) { const el = drag.el, eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; el.addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => el.removeEventListener('click', eat, { capture: true }), 60); } drag = null; });
})();
