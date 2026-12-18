// Game state and rules. Real-time: everything is stored as absolute timestamps so growth,
// fusion and boss timers keep running while the page is closed.

const SAVE_KEY = 'kageeshi-save-v1';

const G = {
  S: null,
  noSave: false,

  now: () => Date.now(),
  dur: (ms) => ms / SPEED,

  fresh() {
    const t = this.now();
    const S = {
      v: 1, lv: 1, xp: 0, coin: 200, gemPaid: 0, gemFree: 60, fuku: 3, pity: 0,
      items: { 'seed:white.beast': 2, 'seed:vermil.bird': 2, 'fire:white': 4, 'fire:vermil': 4, 'fire:indigo': 2, 'fire:gold': 2, 'fire:black': 2, charm: 1 },
      units: [],
      lanterns: Array.from({ length: 4 }, () => ({ seed: null })),
      lanternCap: 4, roomCap: 20, deckCap: 10, deck: [],
      bosses: {}, battle: null, results: null,
      wander: { nextAt: t, until: 0 },
      purchases: [], ageBracket: null, lastLoginDay: null, created: t,
    };
    this.S = S;
    for (const sp of ['white.beast', 'white.beast', 'vermil.beast', 'vermil.beast', 'white.bird', 'vermil.bird']) this.addUnit(sp);
    S.deck = S.units.map((u) => u.id);
    this.migrate();
    this.plant(0, 'white.beast'); this.plant(1, 'vermil.bird');
    return S;
  },

  // ---------- units ----------
  makeUnit(spId, quality = 1, tier = 0) {
    const sp = species(spId), shiny = Math.random() < 0.03;
    const pow0 = BASE_POWER[sp.rarity] * quality * U.rand(0.85, 1.15) * (shiny ? 1.2 : 1);
    return { id: U.uid(), species: spId, tier, shiny, pow0, charm: false, fusing: null, born: this.now() };
  },
  addUnit(spId, quality, tier) { const u = this.makeUnit(spId, quality, tier); this.S.units.push(u); return u; },
  unit(id) { return this.S.units.find((u) => u.id === id); },
  power(u) { return u.pow0 * TIERS[u.tier].mult; },
  canFight(u) { return u && !u.fusing; },
  removeUnit(id) {
    const S = this.S;
    S.units = S.units.filter((u) => u.id !== id);
    S.deck = S.deck.filter((d) => d !== id);
  },
  release(id) {
    const u = this.unit(id); if (!u || u.fusing) return;
    const coin = 5 * species(u.species).rarity * (u.tier + 1);
    if (u.charm) this.give('charm', 1);
    this.removeUnit(id); this.S.coin += coin;
    return coin;
  },
  toggleCharm(id) {
    const u = this.unit(id), S = this.S; if (!u) return;
    if (u.charm) { u.charm = false; this.give('charm', 1); return true; }
    if (!this.take('charm', 1)) return false;
    u.charm = true; return true;
  },
  toggleDeck(id) {
    const S = this.S;
    if (S.deck.includes(id)) { S.deck = S.deck.filter((d) => d !== id); return true; }
    if (S.deck.length >= S.deckCap) return false;
    S.deck.push(id); return true;
  },

  // ---------- items / currency ----------
  count(k) { return this.S.items[k] || 0; },
  give(k, n = 1) {
    const m = /^(.*)\*(\d+)$/.exec(k);
    if (m) { k = m[1]; n *= Number(m[2]); }
    this.S.items[k] = (this.S.items[k] || 0) + n; return [k, n];
  },
  take(k, n = 1) { if (this.count(k) < n) return false; this.S.items[k] -= n; if (!this.S.items[k]) delete this.S.items[k]; return true; },
  gems() { return this.S.gemFree + this.S.gemPaid; },
  spendGems(n) {
    const S = this.S; if (this.gems() < n) return false;
    const f = Math.min(S.gemFree, n); S.gemFree -= f; S.gemPaid -= n - f; return true;
  },
  xpNeed(lv) { return Math.round(40 * Math.pow(lv, 1.6)); },
  addXp(n) {
    const S = this.S; S.xp += n; let up = 0;
    while (S.xp >= this.xpNeed(S.lv)) { S.xp -= this.xpNeed(S.lv); S.lv++; up++; }
    return up;
  },

  // ---------- garden grid ----------
  // S.garden = { open: [0/1 per cell], objs: [{ uid, id, x, y, li?, t0? }], inv: { id: n } }.
  // Lantern objects point at S.lanterns[li] (growth state lives there, as before).
  migrate() {
    const S = this.S;
    const { cols, rows, open } = GARDEN, blank = () => { const a = Array(cols * rows).fill(0); for (let y = open[1]; y < open[1] + open[3]; y++) for (let x = open[0]; x < open[0] + open[2]; x++) a[y * cols + x] = 1; return a; };
    if (S.garden) {
      // v1 estates were 8×6: move everything onto the 10×10 estate (8×8 open by default)
      if (S.garden.open.length !== cols * rows) {
        const old = S.garden.open, a = blank();
        old.forEach((v, i) => { if (v) a[(((i / 8) | 0) + 2) * cols + (i % 8) + 1] = 1; });
        S.garden.open = a; for (const o of S.garden.objs) { o.x += 1; o.y += 2; }
      }
      return;
    }
    const g = S.garden = { open: blank(), objs: [], inv: {} };
    const spots = [[3, 4], [4, 4], [5, 4], [6, 4], [3, 3], [6, 3], [4, 3], [5, 3], [3, 5], [6, 5], [4, 5], [5, 5]];
    S.lanterns.forEach((L, i) => { const [x, y] = spots[i]; g.objs.push({ uid: U.uid(), id: 'lantern', x, y, li: i }); });
    g.objs.push({ uid: U.uid(), id: 'stonelantern', x: 4, y: 5 }, { uid: U.uid(), id: 'flowers', x: 2, y: 2 }, { uid: U.uid(), id: 'bamboo', x: 7, y: 2 });
  },
  cellOpen(x, y) { const { cols, rows } = GARDEN; return x >= 0 && y >= 0 && x < cols && y < rows && !!this.S.garden.open[y * cols + x]; },
  objAt(x, y) { return this.S.garden.objs.find((o) => { const d = DECOR[o.id]; return x >= o.x && x < o.x + (d.w || 1) && y >= o.y && y < o.y + (d.h || 1); }); },
  canPlace(id, x, y, ignore) {
    const d = DECOR[id];
    for (let j = 0; j < (d.h || 1); j++) for (let i = 0; i < (d.w || 1); i++) {
      if (!this.cellOpen(x + i, y + j)) return false;
      const o = this.objAt(x + i, y + j); if (o && o !== ignore) return false;
    }
    return true;
  },
  ownedCount(id) { const g = this.S.garden; return g.objs.filter((o) => o.id === id).length + (g.inv[id] || 0); },
  openedCount() { return this.S.garden.open.reduce((a, b) => a + b, 0); },
  canOpen(x, y) {
    if (this.cellOpen(x, y)) return false;
    const { cols, rows } = GARDEN; if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.cellOpen(x + dx, y + dy));
  },
  openPlot(x, y) {
    const S = this.S, price = plotPrice(this.openedCount());
    if (!this.canOpen(x, y)) return 'no';
    if (S.coin < price) return 'coin';
    S.coin -= price; S.garden.open[y * GARDEN.cols + x] = 1; return 'ok';
  },
  decorPrice(id) { return id === 'lantern' ? lanternCoinPrice(this.S.lanterns.length + (this.S.garden.inv.lantern || 0)) : DECOR[id].price; },
  buyDecor(id) {
    const S = this.S, d = DECOR[id], price = this.decorPrice(id);
    if (id === 'lantern' ? S.lanterns.length + (S.garden.inv.lantern || 0) >= LANTERN_MAX : this.ownedCount(id) >= d.max) return 'max';
    if (S.lv < (d.lv || 1)) return 'lv';
    if (S.coin < price) return 'coin';
    S.coin -= price; S.garden.inv[id] = (S.garden.inv[id] || 0) + 1; return 'ok';
  },
  place(id, x, y) {
    const S = this.S, g = S.garden;
    if (!(g.inv[id] > 0) || !this.canPlace(id, x, y)) return false;
    g.inv[id]--; if (!g.inv[id]) delete g.inv[id];
    const o = { uid: U.uid(), id, x, y };
    if (id === 'lantern') { S.lanterns.push({ seed: null }); S.lanternCap = S.lanterns.length; o.li = S.lanterns.length - 1; }
    if (DECOR[id].every) o.t0 = this.now();
    g.objs.push(o); return o;
  },
  moveObj(uid, x, y) {
    const o = this.S.garden.objs.find((q) => q.uid === uid);
    if (!o || !this.canPlace(o.id, x, y, o)) return false;
    o.x = x; o.y = y; return true;
  },
  // Put an object back into the inventory. A lantern can only be stored while it is empty.
  storeObj(uid) {
    const S = this.S, g = S.garden, o = g.objs.find((q) => q.uid === uid); if (!o) return false;
    if (o.id === 'lantern') {
      if (S.lanterns[o.li].seed) return 'busy';
      S.lanterns.splice(o.li, 1); S.lanternCap = S.lanterns.length;
      for (const q of g.objs) if (q.id === 'lantern' && q.li > o.li) q.li--;
    }
    if (DECOR[o.id].every) this.collect(uid);
    g.objs = g.objs.filter((q) => q !== o); g.inv[o.id] = (g.inv[o.id] || 0) + 1; return true;
  },
  fuzei() { return this.S.garden.objs.reduce((s, o) => s + (DECOR[o.id].fuzei || 0), 0); },
  // Growth bonus for a lantern: decorations within one cell of it (Chebyshev) add their boost.
  boostAt(li) {
    const o = this.S.garden.objs.find((q) => q.id === 'lantern' && q.li === li); if (!o) return 0;
    let b = 0;
    for (const q of this.S.garden.objs) {
      const d = DECOR[q.id]; if (!d.boost) continue;
      const dx = Math.max(q.x - o.x, o.x - (q.x + (d.w || 1) - 1), 0), dy = Math.max(q.y - o.y, o.y - (q.y + (d.h || 1) - 1), 0);
      if (Math.max(dx, dy) <= 1) b += d.boost;
    }
    return Math.min(BOOST_CAP, b);
  },
  // Producers: how much is waiting to be collected.
  pending(o) {
    const d = DECOR[o.id]; if (!d.every) return 0;
    return Math.min(d.cap, Math.floor((this.now() - o.t0) / this.dur(d.every * 60000)));
  },
  stallYield() { return Math.round(DECOR.stall.yield * (1 + this.fuzei() / 40)); },
  collect(uid) {
    const o = this.S.garden.objs.find((q) => q.uid === uid); if (!o) return null;
    const d = DECOR[o.id], n = this.pending(o); if (!n) return null;
    const per = this.dur(d.every * 60000);
    o.t0 = n >= d.cap ? this.now() : o.t0 + n * per;
    if (o.id === 'stall') { const c = n * this.stallYield(); this.S.coin += c; return { coin: c }; }
    const got = {}; for (let i = 0; i < n; i++) { const k = 'fire:' + U.pick(BASE_COLORS); this.give(k, 1); got[k] = (got[k] || 0) + 1; }
    return { items: got };
  },

  // ---------- lanterns (growing) ----------
  // key: item key like 'seed:white.beast' or 'seed:white.beast@q' (上種 = better quality).
  plant(i, key) {
    const L = this.S.lanterns[i]; if (!L || L.seed) return false;
    if (!key.startsWith('seed:')) key = 'seed:' + key;
    const [base, q] = key.split('@'), spId = base.slice(5), quality = q ? 1.2 : 1;
    if (!this.take(key, 1)) return false;
    Object.assign(L, { seed: spId, quality, plantedAt: this.now(), growMs: this.dur(species(spId).growMs) / (1 + this.boostAt(i)) });
    return true;
  },
  ready(L) { return L.seed && this.now() >= L.plantedAt + L.growMs; },
  remaining(L) { return Math.max(0, L.plantedAt + L.growMs - this.now()); },
  harvest(i) {
    const S = this.S, L = S.lanterns[i];
    if (!this.ready(L)) return null;
    if (S.units.length >= S.roomCap) return 'full';
    const u = this.addUnit(L.seed, L.quality);
    S.lanterns[i] = { seed: null };
    return u;
  },
  rushAllCost: 20,
  rushAll() {
    const S = this.S, growing = S.lanterns.filter((L) => L.seed && !this.ready(L));
    if (!growing.length) return 'none';
    if (!this.spendGems(this.rushAllCost)) return false;
    for (const L of growing) L.plantedAt -= this.dur(60 * 60000) * (species(L.seed).rarity >= 4 ? 0.5 : 1);  // rare seeds resist rushing
    return true;
  },

  // ---------- fusion ----------
  fusionCheck(u) {
    if (!u || u.fusing) return { ok: false, why: '合成中' };
    if (u.tier >= TIERS.length - 1) return { ok: false, why: '最上位です' };
    const need = fusionNeeds(u);
    const lack = Object.entries(need).filter(([k, n]) => this.count(k) < n);
    return { ok: !lack.length, need, lack };
  },
  fuse(id) {
    const u = this.unit(id), chk = this.fusionCheck(u);
    if (!chk.ok) return false;
    for (const [k, n] of Object.entries(chk.need)) this.take(k, n);
    if (this.S.deck.includes(id)) this.S.deck = this.S.deck.filter((d) => d !== id);
    u.fusing = { endsAt: this.now() + this.dur(fusionMs(u)) };
    return true;
  },
  fuseFinishCost(u) { return Math.max(2, Math.ceil((u.fusing.endsAt - this.now()) / this.dur(60000) / 12)) * (1 + u.tier); },
  fuseFinish(id) {
    const u = this.unit(id); if (!u || !u.fusing) return false;
    if (!this.spendGems(this.fuseFinishCost(u))) return false;
    u.fusing.endsAt = this.now(); this.tick(); return true;
  },

  // ---------- bosses ----------
  bossDef(id) { return BOSSES.find((b) => b.id === id); },
  bossState(id) { return this.S.bosses[id] || (this.S.bosses[id] = { lv: 1, kills: 0 }); },
  bossUnlocked(b) {
    if (this.S.lv < b.reqLv) return false;
    if (b.kind === 'campaign' && b.order > 1) {
      const prev = BOSSES.find((x) => x.kind === 'campaign' && x.order === b.order - 1);
      return this.bossState(prev.id).kills > 0;
    }
    if (b.kind === 'wander') return this.now() < this.S.wander.until;
    return true;
  },
  bossHp(b, lv) {
    let hp = b.hp * (b.leveled ? Math.pow(b.growth, lv - 1) : 1);
    if (b.scaleWithPlayer) hp *= 1 + 0.35 * (this.S.lv - 1);
    return Math.round(hp);
  },
  startBattle(id) {
    const S = this.S, b = this.bossDef(id);
    if (S.battle) return 'busy';
    if (!this.bossUnlocked(b)) return 'locked';
    const lv = b.leveled ? this.bossState(id).lv : 0, hp = this.bossHp(b, lv), limit = this.dur(b.limitMin * 60000);
    S.battle = { bossId: id, lv, hp, maxHp: hp, startedAt: this.now(), endsAt: this.now() + limit, limitMs: limit, attacks: 0, ext: 0 };
    if (b.kind === 'wander') S.wander.until = 0;  // claimed
    return 'ok';
  },
  isWeak(b, u) {
    if (!b.weak) return false;
    const sp = species(u.species);
    return (b.weak.color && b.weak.color === sp.color) || (b.weak.lineage && b.weak.lineage === sp.lineage);
  },
  // A unit charges the boss. It almost always breaks; landing the killing blow gives it a chance to survive.
  charge(id) {
    const S = this.S, B = S.battle, u = this.unit(id);
    if (!B || B.over || !this.canFight(u)) return null;
    const b = this.bossDef(B.bossId), weak = this.isWeak(b, u);
    const dmg = this.power(u) * (weak ? WEAK_MULT : 1);
    B.hp = Math.max(0, B.hp - dmg); B.attacks++;
    const killed = B.hp <= 0;
    let fate;
    if (killed && Math.random() < 0.5) fate = 'survived';
    else if (u.charm) { u.charm = false; fate = 'saved'; }
    else { fate = 'dead'; this.removeUnit(id); }
    if (killed) B.over = 'kill';
    return { unit: u, dmg, weak, killed, fate, ratio: B.hp / B.maxHp };
  },
  extendCost() { return [10, 25][this.S.battle ? this.S.battle.ext : 0]; },
  canExtend() { const B = this.S.battle; return B && !B.over && B.ext < 2 && B.hp / B.maxHp <= 0.3; },
  extend() {
    const B = this.S.battle; if (!this.canExtend()) return false;
    if (!this.spendGems(this.extendCost())) return false;
    B.endsAt += B.limitMs * [0.1, 0.05][B.ext]; B.ext++; return true;
  },
  // Ends the fight and grants rewards. Rewards only at the end; retreat forfeits everything.
  endBattle(reason) {
    const S = this.S, B = S.battle; if (!B) return;
    const b = this.bossDef(B.bossId), res = { boss: b.name, lv: B.lv, reason, items: [], coin: 0, xp: 0, fuku: 0, levelUp: 0 };
    if (reason === 'kill') {
      const st = this.bossState(b.id), lvm = b.leveled ? Math.pow(1.18, B.lv - 1) : 1;
      const n = 1 + Math.floor((B.lv || 0) / 5) + (b.kind === 'campaign' && st.kills === 0 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const d = U.weighted(b.drops), q = U.randi(d.q[0], d.q[1]) + (b.leveled ? Math.floor(B.lv / 8) : 0);
        const [k, got] = this.give(d.k, q), same = res.items.find((x) => x[0] === k);
        if (same) same[1] += got; else res.items.push([k, got]);
      }
      res.coin = Math.round(b.coin * lvm); res.xp = Math.round(b.xp * lvm); res.fuku = b.fuku + (b.leveled ? Math.floor(B.lv / 10) : 0);
      st.kills++; if (b.leveled) st.lv++;
    } else if (reason === 'timeout' && B.attacks > 0) {
      res.xp = Math.round(b.xp * 0.2);
    }
    S.coin += res.coin; S.fuku += res.fuku; res.levelUp = this.addXp(res.xp);
    S.battle = null; S.results = res;
    return res;
  },

  // ---------- draws ----------
  drawCost(kind, n) { return kind === 'paid' ? (n === 10 ? DRAWS.paid.cost10 : DRAWS.paid.cost * n) : DRAWS.free.cost * n; },
  draw(kind, n) {
    const S = this.S, cost = this.drawCost(kind, n);
    if (kind === 'paid') { if (!this.spendGems(cost)) return null; S.pity += n; }
    else { if (S.fuku < cost) return null; S.fuku -= cost; }
    const pool = drawPool(), rates = DRAWS[kind].rates, out = [];
    for (let i = 0; i < n; i++) {
      const tier = U.weighted(Object.entries(rates).map(([k, w]) => ({ k, w }))).k;
      const key = U.pick(pool[tier]);
      const [k, q] = this.give(key, 1);
      out.push({ tier, k, q });
    }
    return out;
  },
  pityExchange(key) {
    const S = this.S; if (S.pity < DRAWS.paid.pity || !drawPool().SSR.includes(key)) return false;
    S.pity -= DRAWS.paid.pity; this.give(key, 1); return true;
  },

  // ---------- shop ----------
  buyShop(i) {
    const it = SHOP[i], S = this.S;
    if (!it || S.lv < it.lv || S.coin < it.price) return false;
    S.coin -= it.price;
    this.give(it.k + (it.quality ? '@q' : ''), 1);
    return true;
  },
  buyGemItem(id) {
    const S = this.S, it = GEM_ITEMS.find((x) => x.id === id);
    if (id === 'lantern' && S.lanterns.length + (S.garden.inv.lantern || 0) >= LANTERN_MAX) return 'max';
    if (id === 'rooms' && S.roomCap >= 40) return 'max';
    if (id === 'deck' && S.deckCap >= 14) return 'max';
    if (!this.spendGems(it.gems)) return false;
    if (id === 'lantern') S.garden.inv.lantern = (S.garden.inv.lantern || 0) + 1;   // placed from the garden
    if (id === 'rooms') S.roomCap = Math.min(40, S.roomCap + 5);
    if (id === 'charm3') this.give('charm', 3);
    if (id === 'deck') S.deckCap = Math.min(14, S.deckCap + 2);
    return true;
  },

  // ---------- time ----------
  tick() {
    const S = this.S, t = this.now(), ev = [];
    for (const u of S.units) if (u.fusing && t >= u.fusing.endsAt) { u.fusing = null; u.tier++; ev.push({ type: 'fused', unit: u }); }
    if (S.battle && !S.battle.over && t >= S.battle.endsAt) S.battle.over = 'timeout';
    if (t >= S.wander.nextAt) { S.wander.until = t + this.dur(WANDER_STAYS_MS); S.wander.nextAt = t + this.dur(WANDER_EVERY_MS); ev.push({ type: 'wander' }); }
    const day = new Date().toDateString();
    if (S.lastLoginDay !== day) { S.lastLoginDay = day; S.fuku += 1; ev.push({ type: 'login' }); }
    return ev;
  },

  // Local first: always write localStorage. When embedded in Workbench, also push to the server
  // (at most every 10s, or immediately with flush) so the save follows you between devices.
  save(flush) {
    if (this.noSave || !this.S) return;
    const body = JSON.stringify({ ...this.S, savedAt: 0 });
    if (body !== this._last) { this._last = body; this.S.savedAt = Date.now(); this._dirty = true; }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.S)); } catch (e) { /* storage full / private mode */ }
    if (Remote.on && this._dirty && (flush || Date.now() - (this._pushedAt || 0) > 10000)) Remote.push(flush);
  },
  load() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { this.S = JSON.parse(raw); this.migrate(); return true; } } catch (e) { /* corrupt save */ }
    this.fresh(); return false;
  },
  reset() {
    this.noSave = true; localStorage.removeItem(SAVE_KEY);
    if (Remote.on) Remote.clear().finally(() => location.reload()); else location.reload();
  },
};

// Server save sync, only when served by Workbench (/api/wapp/kageeshi/play/…). savedAt = last-writer-wins key.
const Remote = {
  on: /\/api\/wapp\/kageeshi\/play\//.test(location.pathname),
  url: location.pathname.replace(/\/play\/.*$/, '/save'),
  // Returns true when the server copy was newer and replaced the local one.
  async pull() {
    try {
      const d = await (await fetch(this.url, { cache: 'no-store' })).json();
      if (d.save && d.savedAt > (G.S.savedAt || 0)) { G.S = d.save; G.migrate(); G._last = null; localStorage.setItem(SAVE_KEY, JSON.stringify(G.S)); return true; }
      if ((G.S.savedAt || 0) > d.savedAt) { G._dirty = true; this.push(); }
    } catch (e) { /* offline: keep playing on the local save */ }
    return false;
  },
  push(keepalive) {
    G._pushedAt = Date.now(); G._dirty = false;
    fetch(this.url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ save: G.S, savedAt: G.S.savedAt }), keepalive: !!keepalive })
      .then((r) => { if (r.status === 409) return r.json().then((d) => { if (d.save) { G.S = d.save; G.migrate(); G._last = null; UI.render(); UI.toast('別の端末のセーブを読み込みました'); } }); })
      .catch(() => { G._dirty = true; });
  },
  clear() { return fetch(this.url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ save: null, savedAt: Date.now() }) }).catch(() => {}); },
};
