// 墨守絵巻 — app shell: real screens with their own backgrounds and an ink-wipe
// transition. title → home → (map | formation | units | base) → battle → result.
'use strict';

const SAVE_KEY = 'bokushu-save-v1';
const PIG = { shu: { n: '朱', c: '#b8322a' }, ai: { n: '藍', c: '#2f5d8a' }, kin: { n: '金', c: '#b8902c' } };
const UNLOCK = { yari: '1-3', yumi: '1-6', neko: '1-10', byobu: '1-16', sumo: '1-22', daihitsu: '1-30', chochin: '2-12' };
const UPS = {
  hp: { n: '楼の堅さ', d: '硯楼の体力', per: 250, apply: l => BONUS.baseHp = l * 250 },
  cap: { n: '大墨壺', d: '墨の上限', per: 120, apply: l => BONUS.inkCap = l * 120 },
  start: { n: '朝の一磨り', d: '出陣時の墨', per: 50, apply: l => BONUS.inkStart = l * 50 },
  cannon: { n: '大筆の太さ', d: '大筆のダメージ', per: 25, apply: () => {} },
};
const UP_MAX = 5;
const STAGES = STAGES_ALL;
const PITY = 5;
// After a stage is cleared, a far-too-strong 裏の滲み sometimes shows up there. Beat it once for that stage's お宝.
const URA_P = .12;
// ---------- 連携: units that fight well together (just put them in the same formation) ----------
const COMBOS = [
  { n: '紙と盾', u: ['kami', 'tate'], d: '全ての兵の体力 +10%', f: P => P.hp += .1 },
  { n: '足軽三人衆', u: ['kami', 'fude', 'yari'], d: '全ての兵の攻撃 +8%', f: P => P.atk += .08 },
  { n: '早描き', u: ['kami', 'kaeru'], d: '再出撃までの時間 −15%', f: P => P.cd += .15 },
  { n: '舞と蛙', u: ['ougi', 'kaeru'], d: '出陣時の墨 +150', f: P => P.startInk += 150 },
  { n: '絵馬と屏風', u: ['ema', 'byobu'], d: '硯楼の体力 +600', f: P => P.baseHp += 600 },
  { n: '弓と鷹', u: ['yumi', 'taka'], d: '「効果大」の上乗せ +40%', f: P => P.vs += .4 },
  { n: '鬼瓦と鍋蓋', u: ['onigawara', 'tate'], d: '大滲みの衝撃で吹き飛ばない', f: P => { P.brace = true; } },
  { n: '拾い墨', u: ['yari', 'ema', 'ougi'], d: '滲みを倒した時の墨 +50%', f: P => P.bounty += .5 },
  { n: '大筆と墨龍', u: ['daihitsu', 'ryu'], d: '墨のたまる速さ +15%', f: P => P.ink += .15 },
  { n: '天翔ける', u: ['ryu', 'suzaku'], d: '全ての兵の攻撃 +15%', f: P => P.atk += .15 },
  { n: '風雷', u: ['fujin', 'raijin'], d: '大筆がたまる時間 −30%・当たると2秒止める', f: P => { P.cannonT += .3; P.cannonStop = true; } },
];
COMBOS.push(...MORE_COMBOS);
const activeCombos = (form = Meta.S.form) => COMBOS.filter(c => c.u.every(k => form.includes(k)));
// ---------- 筆の道: each unit changes a little at Lv10 and Lv20 (automatic — nothing to equip) ----------
const ROAD_FORM = [2, 3];
const ROAD = {
  kami: [['再出撃 −20%', d => d.cd *= .8], ['体力 +30%', d => d.hp *= 1.3]],
  fude: [['獣を止める確率 +15%', d => d.stop.p += .15], ['攻撃 +20%', d => d.atk *= 1.2]],
  tate: [['体力 +25%', d => d.hp *= 1.25], ['ふっとびにくい', d => d.kb = Math.max(1, d.kb - 2)]],
  yari: [['射程 +20', d => d.range += 20], ['獣にさらに強い', d => d.vs['獣'] += .5]],
  yumi: [['攻撃 +20%', d => d.atk *= 1.2], ['ふっとばし +20%', d => d.kbc.p += .2]],
  byobu: [['墨 −30', d => d.cost -= 30], ['体力 +25%', d => d.hp *= 1.25]],
  daihitsu: [['範囲 +40', d => d.area += 40], ['再出撃 −20%', d => d.cd *= .8]],
  kaeru: [['速さ +20%', d => d.speed *= 1.2], ['攻撃 +25%', d => d.atk *= 1.25]],
  ema: [['体力 +25%', d => d.hp *= 1.25], ['墨 −20', d => d.cost -= 20]],
  ougi: [['止める確率 +10%', d => d.stop.p += .1], ['射程 +40', d => d.range += 40]],
  taka: [['攻撃 +20%', d => d.atk *= 1.2], ['再出撃 −20%', d => d.cd *= .8]],
  onigawara: [['体力 +25%', d => d.hp *= 1.25], ['硬にさらに強い', d => d.vs['硬'] += .5]],
  ryu: [['範囲 +40', d => d.area += 40], ['攻撃 +25%', d => d.atk *= 1.25]],
  suzaku: [['攻撃 +20%', d => d.atk *= 1.2], ['体力 +30%', d => d.hp *= 1.3]],
  fujin: [['ふっとばし +15%', d => d.kbc.p += .15], ['射程 +40', d => d.range += 40]],
  raijin: [['しびれる時間 +1秒', d => d.stop.t += 1], ['攻撃 +25%', d => d.atk *= 1.25]],
  neko: [['速さ +15%', d => d.speed *= 1.15], ['獣にさらに強い', d => d.vs['獣'] += .5]],
  sumo: [['体力 +25%', d => d.hp *= 1.25], ['押し返す確率 +15%', d => d.kbc.p += .15]],
  chochin: [['範囲 +30', d => d.area += 30], ['白にさらに強い', d => d.vs['白'] += .6]],
  tanuki: [['体力 +30%', d => d.hp *= 1.3], ['攻撃 +25%', d => d.atk *= 1.25]],
  tengu: [['射程 +40', d => d.range += 40], ['ふっとばし +15%', d => d.kbc.p += .15]],
  musha: [['攻撃 +20%', d => d.atk *= 1.2], ['体力 +25%', d => d.hp *= 1.25]],
  kyubi: [['範囲 +40', d => d.area += 40], ['白にさらに強い', d => d.vs['白'] += .6]],
  shuten: [['攻撃 +20%', d => d.atk *= 1.2], ['硬にさらに強い', d => d.vs['硬'] += .6]],
  sakura: [['癒やし +50%', d => d.heal *= 1.5], ['止める確率 +15%', d => d.stop.p += .15]],
  yuki: [['凍る時間 +1秒', d => d.stop.t += 1], ['攻撃 +25%', d => d.atk *= 1.25]],
};
// ---------- 絵巻くじ (gacha) ----------
const RAR = { R: { n: '良筆', c: '#5f86a8' }, SR: { n: '名筆', c: '#c99a2a' }, UR: { n: '神筆', c: '#d0402a' } };
const RATES = { R: 70, SR: 26, UR: 4 };          // % per draw; the 10th draw of a 10/11-pull is 名筆以上 (SR 86.67% / UR 13.33%)
const G_COST = 150, G_COST10 = 1500, G_FIRST = 75, PLUS_MAX = 10, DUP_ZENI = 300, ZUKAN_KIN = 10;
const BANNERS0 = [
  { id: 'ten', name: '天翔ける絵巻', feat: ['ryu', 'suzaku'], img: 'banner-ten', limited: true, until: '期間限定 ・ 12月31日まで', d: '墨の龍と朱の鳥。空から滲みを焼き払う神筆が目玉。期間中は11連が引ける。' },
  { id: 'fuurai', name: '風雷の絵巻', feat: ['fujin', 'raijin'], img: 'banner-fuurai', until: '常設', d: '風と雷の神筆が目玉。まとめてふっとばし、しびれさせる。' },
];
const BANNERS = BANNERS0.concat(MORE_BANNERS);
const poolOf = (b, r) => r === 'UR' ? b.feat : GACHA_UNITS.filter(k => DEFS[k].rar === r);
const KIN_PACKS = [{ id: 'k160', kin: 160, yen: 160 }, { id: 'k500', kin: 500, yen: 490 }, { id: 'k1600', kin: 1600, yen: 1480 }, { id: 'k3300', kin: 3300, yen: 2940 }, { id: 'k5200', kin: 5200, yen: 4400 }];
const AGE_CAPS = { u16: 5000, u20: 10000, adult: Infinity };
// ---------- 気力 (sortie stamina) ----------
const KI_SEC = 180, KI_REFILL = 50;
const kiMax = () => rankKiMax(Meta.S.rank.lv);
Object.assign(PERK, { cannonPow: 0, cannonGold: false, kiRegen: 0 });
const PERK0 = JSON.stringify(PERK);
function prepBattle() {
  Object.assign(PERK, JSON.parse(PERK0));
  for (const c of activeCombos()) c.f(PERK);
  for (const id in Meta.S.ura) if (TREASURE[id]) TREASURE[id].f(PERK);
  for (const s of TSETS) if (s.need.every(i => Meta.S.ura[i])) s.f(PERK);
  const cos = Meta.costume(); if (cos.f) cos.f(PERK);
  PERK.cannonPow = (PERK.cannonPow || 0) + rankCannon(Meta.S.rank.lv);
  for (const k of ROSTER) {
    const d = JSON.parse(JSON.stringify(DEFS[k])), form = Meta.unit(k).form;
    (ROAD[k] || []).forEach(([, f], i) => { if (form >= ROAD_FORM[i]) f(d); });
    if (form >= 2 && typeof FRAMES !== 'undefined' && FRAMES[k + form]) d.fk = k + form;
    if (form >= 2) d.s *= form === 3 ? 1.16 : 1.07;   // each form draws a little larger
    BDEF[k] = d;
  }
}
// which allies answer a trait (shown on the stage panel and in the loss advice)
function counters(tr) {
  return ROSTER.filter(k => { const d = DEFS[k]; return (d.vs && d.vs[tr]) || (d.stop && d.stop.tr === tr) || (d.kbc && d.kbc.tr === tr) || (d.tough && d.tough[tr]); });
}
// コマ talks on the home screen (tap her line for another)
function komaTalk() {
  const S = Meta.S, c = Meta.costume(), cl = id => S.cleared[id];
  const L = ['描けば、守れる。……よし。', '師匠の筆、ちょっと重いんだよね。', '強化した子は、ちゃんと顔つきが変わるんだよ。'];
  if (!cl('1-1')) L.push('まずは村はずれから。滲みを押し返そう！');
  else if (!cl('1-8')) L.push('割れた墨壺……あれ、誰が割ったんだろう。');
  else if (!cl('2-8')) L.push('師匠の字、山の方に続いてた。', '山寺の鴉、すごく速いから気をつけてね。');
  else if (!cl('3-8')) L.push('白描……師匠の兄弟子。どうして色を消すの。', '白い滲みは、火に弱いみたい。提灯持ちの出番だね。');
  else L.push('都に色が戻ってきたね。', '師匠、どこかで見てるかな。');
  if (Object.keys(S.ura).length) L.push('裏の滲みのお宝、まだ集めきってないよ。');
  if (S.haya) L.push(`早筆札が${S.haya}枚あるよ。急ぐ戦いで使ってね。`);
  if (Meta.ki() >= kiMax()) L.push('気力がいっぱい！　出陣しよう。');
  if (c.id !== 'koma') L.push(`この${c.n}、どうかな？　似合う？`);
  if (Meta.dailyNew) { Meta.dailyNew = false; return `おはよう！　今日の早筆札、${HAYA_DAILY}枚置いといたよ。`; }
  return L[Math.floor(Math.random() * L.length)];
}
const INTRO = ['描かれたものだけが息をする、絵巻の国。', 'ある晩、大きな墨壺が割れ、', '形をもたない〈滲み〉が頁を喰いはじめた。', '村に残ったのは、見習い絵師のコマと、師匠の古い筆だけ。', '「描けば、守れる。」'];

// ---------- save ----------
const Meta = {
  S: null,
  load() {
    try { this.S = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) {}
    if (!this.S) this.S = { zeni: 0, pig: { shu: 0, ai: 0, kin: 0 }, miss: 0, units: {}, up: {}, cleared: {}, intro: false };
    const S = this.S;
    delete S.koko; delete S.learned; delete S.equip;   // 心得 is gone
    S.best = S.best || {}; S.tries = S.tries || {}; S.owned = S.owned || {}; S.zukan = S.zukan || {}; S.ura = S.ura || {};
    // page ids moved to 帖-頁 (s1 → 1-1 …)
    for (const key of ['cleared', 'best', 'tries', 'ura', 'seen']) if (S[key]) for (const o in OLD_ID) if (o in S[key]) { S[key][OLD_ID[o]] = S[key][o]; delete S[key][o]; }
    S.kin = S.kin || { paid: 0, free: 150 };             // opening gift: one single draw
    S.pool = S.pool || []; S.zclaim = S.zclaim || {};
    S.rank = S.rank || { lv: 1, xp: 0 };
    S.ki = S.ki || { v: rankKiMax(S.rank.lv), t: Date.now() }; S.purchases = S.purchases || [];
    S.foes = S.foes || {}; S.haya = S.haya ?? 3; S.useHaya = !!S.useHaya;
    S.kise = S.kise || { on: 'koma', owned: { koma: 1 } };
    for (const k of ROSTER) {
      const u = this.S.units[k] = Object.assign({ lv: 1, form: 1, plus: 0 }, this.S.units[k]);
      if (u.evo !== undefined) { if (u.evo) { u.form = 2; u.lv = Math.max(1, u.lv - 10); } delete u.evo; }
      u.lv = Math.min(u.lv, FORM_CAP[u.form]);
    }
    for (const k in UPS) this.S.up[k] = this.S.up[k] || 0;
    if (!this.S.form) this.S.form = ROSTER.filter(k => this.unlocked(k)).slice(0, 10);
    this.S.form = this.S.form.filter(k => this.unlocked(k));
    for (const k of ROSTER) if (this.unlocked(k)) S.zukan[k] = 1;   // no reward for what you already had
    for (const k in UPS) UPS[k].apply(this.S.up[k]);
    this.daily(); this.kiseCheck();
  },
  save() { this.S.savedAt = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.S)); } catch (e) {} Remote.queue(); },
  unit(k) { return this.S.units[k] || { lv: 1, form: 1, plus: 0 }; },
  // effective level: 二形 starts above 一形 Lv10, 三形 above 二形 Lv20 — evolving never makes a unit weaker
  lv(k) { const u = this.unit(k); return (u.form === 1 ? u.lv : u.form === 2 ? 11 + u.lv : 33 + u.lv) + (u.plus || 0); },
  unlocked(k) { return DEFS[k].gacha ? !!this.S.owned[k] : !UNLOCK[k] || this.S.cleared[UNLOCK[k]]; },
  name(k, form = this.unit(k).form) { return form === 1 ? DEFS[k].name : FORM_NAME[k][form - 2]; },
  art(k, kind = 'f', form = this.unit(k).form) { return `assets/img/${kind}-${k}${form >= 2 ? form : ''}.webp`; },
  lvCap(k) { return FORM_CAP[this.unit(k).form]; },
  tier(k) { const d = DEFS[k]; return d.rar ? { R: 1, SR: 2, UR: 3 }[d.rar] : d.star; },
  lvCost(k) { const u = this.unit(k); return Math.round((30 + u.lv * 22 * this.tier(k)) * [1, 1, 2.2, 4][u.form]); },
  evo3Need() { return EVO3_N - (this.S.ura.g3 ? 1 : 0); },
  upCost(k) { return 120 * (this.S.up[k] + 1); },
  kin() { return this.S.kin.paid + this.S.kin.free; },
  spendKin(n) { const K = this.S.kin; if (K.paid + K.free < n) return false; const a = Math.min(K.free, n); K.free -= a; K.paid -= n - a; return true; },   // 無償 first
  spendPaid(n) { if (this.S.kin.paid < n) return false; this.S.kin.paid -= n; return true; },
  costume() { return COSTUMES.find(c => c.id === this.S.kise.on) || COSTUMES[0]; },
  kiRegen() { const P = { kiRegen: 0 }; const c = this.costume(); if (c.f) { const q = Object.assign({}, PERK, P); c.f(q); P.kiRegen = q.kiRegen; } return 1 + P.kiRegen + (this.S.ura.g2 ? .05 : 0); },
  kiSec() { return KI_SEC / (Number(Q.get('kispeed')) || 1) / this.kiRegen(); },
  ki() {   // regenerate 気力 from real time
    const K = this.S.ki, sec = this.kiSec(), now = Date.now(), max = kiMax();
    if (K.v >= max) { K.t = now; return K.v; }
    const n = Math.floor((now - K.t) / 1000 / sec);
    if (n > 0) { K.v = Math.min(max, K.v + n); K.t += n * sec * 1000; if (K.v >= max) K.t = now; }
    return K.v;
  },
  kiNext() { return Math.max(0, Math.ceil(this.kiSec() - (Date.now() - this.S.ki.t) / 1000)); },
  zukanAdd(k) { if (this.S.zukan[k]) return false; this.S.zukan[k] = 1; return true; },
  foeAdd(k) { if (this.S.foes[k]) return false; this.S.foes[k] = 1; return true; },
  // ログイン: 早筆札 a day
  daily() { const d = new Date().toDateString(); if (this.S.day !== d) { this.S.day = d; this.S.haya += HAYA_DAILY; this.dailyNew = true; this.save(); } },
  // 絵師ランク: every battle gives xp; a rank up raises the 気力 cap, refills it, and gives an 早筆札
  addXp(n) {
    const R = this.S.rank, ups = [];
    R.xp += n;
    while (R.xp >= RANK_XP(R.lv)) { R.xp -= RANK_XP(R.lv); R.lv++; ups.push(R.lv); }
    if (ups.length) { this.S.ki = { v: Math.max(this.ki(), kiMax()), t: Date.now() }; this.S.haya += ups.length; }
    return ups;
  },
  // costumes earned by playing unlock themselves; returns the newly earned ones
  kiseCheck() {
    const S = this.S, got = [];
    const zuk = ROSTER.filter(k => S.zukan[k]).length + Object.keys(S.foes).length, tre = Object.keys(S.ura).length;
    for (const c of COSTUMES) {
      if (S.kise.owned[c.id]) continue;
      const [how, n] = c.how.split(':');
      if (how === 'start' || (how === 'rank' && S.rank.lv >= +n) || (how === 'zukan' && zuk >= +n) || (how === 'treasure' && tre >= +n)) { S.kise.owned[c.id] = 1; got.push(c); }
    }
    return got;
  },
  // 色 that no owned unit can still use for 三形 turns into 絵銭
  pigOverflow() {
    const S = this.S, out = [];
    for (const p in PIG) {
      const need = ROSTER.filter(k => this.unit(k).form < 3 && evoPig(k) === p).length * this.evo3Need();
      const extra = S.pig[p] - need;
      if (extra > 0) { S.pig[p] -= extra; S.zeni += extra * PIG_ZENI[p]; out.push([p, extra]); }
    }
    return out;
  },
  onBattleEnd(win) { App.result(win); },
};
window.Meta = Meta;

// ---------- background canvas ----------
const bgc = document.getElementById('bgc'), bg = bgc.getContext('2d');
const wipeC = document.getElementById('wipe'), wctx = wipeC.getContext('2d');
let bgT = 0;
function ridge(c, base, amp, col, seed, w = W) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= w; x += 8) c.lineTo(x, base - amp * (.55 * Math.sin(x * .004 + seed) + .3 * Math.sin(x * .011 + seed * 2) + .15 * Math.sin(x * .029 + seed * 3)));
  c.lineTo(w, H); c.fill();
}
function fakeUnit(k, x, y, o = {}) {
  return Object.assign({ key: k, d: DEFS[k], dir: 1, x, y, lift: 0, rot: 0, alpha: 1, state: 'ready', st: 0, seed: x % 7, blink: 1, evo: Meta.unit(k).form > 1, flash: 0, phase: 0 }, o);
}
function drawOn(c, fn) { withCtx(c, fn); }
function bigUnit(c, u, sc) {
  drawOn(c, () => { c.save(); c.translate(u.x, u.y); c.scale(sc, sc); c.translate(-u.x, -u.y); drawUnit(u); c.restore(); });
}

const walkers = [];
function resetWalkers() {
  walkers.length = 0;
  const keys = (Meta.S.form.length ? Meta.S.form : ['kami']).slice(0, 4);
  keys.forEach((k, i) => walkers.push(fakeUnit(k, 470 + i * 95, 556 + (i % 2) * 18, { state: 'walk', dir: i % 2 ? -1 : 1, phase: i, wait: rnd(0, 2) })));
}

const BGS = { koma: 'bg-home', chapters: 'bg-map', kise: 'bg-studio', title: 'bg-title', home: 'bg-home', form: 'bg-studio', units: 'bg-units', base: 'bg-base', gacha: 'bg-gacha', gdraw: 'bg-gacha', pool: 'bg-gacha', zukan: 'bg-units', kin: 'bg-gacha' };
Object.values(BGS).concat(['bg-map', 'bg-map2', 'bg-map3', 'bg-story1', 'bg-story2', 'bg-story3', 'bg-story4', 'bg-win', 'bg-lose'], COSTUMES.map(c => c.id)).forEach(img);
function cover(c, im) {
  const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
  c.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
}
const SCENES = {
  base(c, name) { const im = img(name); if (im) cover(c, im); else { c.fillStyle = '#1b1714'; c.fillRect(0, 0, W, H); } },
  title(c, t) {
    this.base(c, 'bg-title');
    for (let i = 0; i < 30; i++) { // drifting gold flecks
      const x = (i * 97 + t * (10 + i % 5 * 5)) % W, y = H - ((i * 53 + t * (14 + i % 3 * 7)) % H);
      c.fillStyle = `rgba(255,214,140,${.25 + (i % 4) * .12})`; c.beginPath(); c.arc(x, y, 1.2 + i % 3, 0, 7); c.fill();
    }
  },
  home(c, t, dt) {
    this.base(c, 'bg-home');
    const k = img(Meta.costume().id) || img('koma');
    G.t = t;
    for (const u of walkers) {
      if (u.wait > 0) { u.wait -= dt; u.state = 'ready'; if (u.wait <= 0) { u.state = 'walk'; u.dir = Math.random() < .5 ? -1 : 1; } }
      else {
        u.x += u.dir * 40 * dt; u.phase += dt * 40 / (11 * u.d.s);
        if (u.x < 440 || u.x > 860) { u.dir *= -1; u.x = clamp(u.x, 440, 860); }
        if (Math.random() < dt * .25) u.wait = rnd(1.2, 3.5);
      }
    }
    const list = walkers.slice().sort((a, b) => a.y - b.y);
    for (const u of list) bigUnit(c, u, 1.25);
    if (k) {
      // コマ: feet stay planted; now and then she hops, swings the brush, or turns to watch the troops
      const A = App.komaAct = App.komaAct || { k: 'idle', t: 0, next: 3, face: 1 };
      A.t += dt;
      if (A.k === 'idle' && A.t > A.next) { A.k = ['hop', 'swing', 'turn', 'swing'][Math.floor(Math.random() * 4)]; A.t = 0; }
      let lift = 0, rot = 0, sx = A.face, sq = 1;
      if (A.k === 'hop') { const p = Math.min(1, A.t / .55); lift = Math.sin(p * Math.PI) * 26; sq = p < .12 || p > .9 ? .97 : 1; if (p >= 1) { A.k = 'idle'; A.t = 0; A.next = rnd(4, 8); } }
      if (A.k === 'swing') { const p = Math.min(1, A.t / 1.1); rot = Math.sin(p * Math.PI * 2) * .07 * (1 - p); if (p > .3 && p < .5 && Math.random() < .5) (App.inkDots = App.inkDots || []).push({ x: 250 + rnd(60, 150) * A.face, y: 702 - rnd(300, 420), vy: rnd(-40, 40), vx: rnd(60, 160) * A.face, t: 0 }); if (p >= 1) { A.k = 'idle'; A.t = 0; A.next = rnd(4, 8); } }
      if (A.k === 'turn') { if (A.t > .2 && A.t < .3) A.face = -A.face; if (A.t > 3) { A.face = 1; A.k = 'idle'; A.t = 0; A.next = rnd(4, 8); } sx = A.face; }
      const h = 470, w = h * k.naturalWidth / k.naturalHeight, br = 1 + Math.sin(t * 1.6) * .004;
      c.fillStyle = `rgba(40,25,10,${.25 - lift * .004})`; c.beginPath(); c.ellipse(250, 700, 110 - lift, 14, 0, 0, 7); c.fill();
      c.save(); c.translate(250, 702 - lift); c.rotate(rot); c.scale(sx, br * sq); c.drawImage(k, -w / 2, -h, w, h); c.restore();
      for (const d of (App.inkDots || [])) { d.t += dt; d.x += d.vx * dt; d.vy += 600 * dt; d.y += d.vy * dt; c.fillStyle = `rgba(20,16,14,${Math.max(0, 1 - d.t)})`; c.beginPath(); c.arc(d.x, d.y, 5, 0, 7); c.fill(); }
      App.inkDots = (App.inkDots || []).filter(d => d.t < 1);
    }
  },
};
function sceneFor(cur) {
  if (cur === 'title') return c => SCENES.title(c, bgT);
  if (cur === 'home') return (c, dt) => SCENES.home(c, bgT, dt);
  if (cur === 'story') return c => SCENES.base(c, App.storyBg || 'bg-story1');
  if (cur === 'result') return c => SCENES.base(c, App.win ? 'bg-win' : 'bg-lose');
  return c => SCENES.base(c, BGS[cur] || 'bg-home');
}

// ---------- screens ----------
const root = document.getElementById('screens');
const esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
const kiHTML = () => { const v = Meta.ki(); return `<span class="ki" title="気力：時間で回復"><img src="assets/img/icon-kiryoku.webp"><b>${v}<small>/${kiMax()}</small></b>${v < kiMax() ? `<em data-kinext>${fmtSec(Meta.kiNext())}</em>` : ''}</span>`; };
const fmtSec = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const curHTML = () => `<div class="cur">${kiHTML()}<span><img src="assets/img/icon-coin.webp"><b>${Meta.S.zeni}</b></span><span class="kin"><img src="assets/img/icon-kinpaku.webp"><b>${Meta.kin()}</b></span>${Object.keys(PIG).map(k => `<span><img src="assets/img/icon-${k}.webp"><b>${Meta.S.pig[k]}</b></span>`).join('')}</div>`;
const header = (title, backTo) => `<header class="hdr"><button class="back" data-go="${backTo}">← もどる</button><h1>${title}</h1>${curHTML()}</header>`;
const rarTag = k => DEFS[k].rar ? `<i class="rar r-${DEFS[k].rar}">${RAR[DEFS[k].rar].n}</i>` : '';
// centred dialog (confirmations, rates, legal) — screens stay screens
function dialog(html, setup) {
  const el = document.createElement('div'); el.className = 'dlg'; el.innerHTML = `<div class="dlg-box">${html}</div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  if (setup) setup(el, close);
  addRuby(el);
  return close;
}
function toast(msg) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = msg; document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 1900); setTimeout(() => el.remove(), 2400);
}
// purchases: Stripe (card / Google Pay) and PayPal through tools/pay-server.mjs; a demo when no server is configured.
// 金箔 bought and 金箔 earned are still counted apart inside the save (the law needs it), but the game just says 金箔.
const PAY_API = window.BOKUSHU_PAY_API || (location.protocol.startsWith('http') ? '/api/pay' : null);
const Pay = {
  cfg: null,
  async config() {
    if (this.cfg) return this.cfg;
    try { this.cfg = PAY_API ? await (await fetch(PAY_API + '/config')).json() : {}; } catch (e) { this.cfg = {}; }
    return this.cfg;
  },
  monthKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); },
  spent() { return Meta.S.purchases.filter(p => p.month === this.monthKey()).reduce((s, p) => s + p.yen, 0); },
  age() {
    const S = Meta.S; if (S.age) return Promise.resolve(true);
    return new Promise(res => dialog(`<h3>年齢の確認</h3><p>未成年の方は、月のご利用金額に上限があります。</p><div class="dcol">
      <button class="sub" data-a="u16">16歳未満（月 ¥5,000 まで）</button><button class="sub" data-a="u20">16〜19歳（月 ¥10,000 まで）</button><button class="sub" data-a="adult">20歳以上</button><button class="ghostb" data-close>やめる</button></div>`,
      (el, close) => { el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { S.age = b.dataset.a; close(); res(true); }); el.querySelector('[data-close]').addEventListener('click', () => res(false)); }));
  },
  // item: { id, yen, label }
  async buy(item) {
    if (!(await this.age())) return false;
    const cap = AGE_CAPS[Meta.S.age];
    if (this.spent() + item.yen > cap) { toast(`今月のご利用上限（¥${cap.toLocaleString()}）を超えるため購入できません`); return false; }
    const c = await this.config(), live = c.stripe || c.paypal;
    const how = await new Promise(res => dialog(`<h3>${esc(item.label)}</h3><p>価格 <b>¥${item.yen.toLocaleString()}</b>（税込）</p>
      <div class="dcol paym">${c.stripe ? '<button class="go" data-m="stripe">カード・Google Pay</button>' : ''}${c.paypal ? '<button class="go paypal" data-m="paypal">PayPal</button>' : ''}
      ${live ? '' : '<p class="demo">決済サーバーが未設定のため、デモで購入します（請求はされません）。</p><button class="go red" data-m="demo">購入する（デモ）</button>'}
      <button class="ghostb" data-close>やめる</button></div>`,
      (el, close) => { el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { close(); res(b.dataset.m); }); el.querySelector('[data-close]').addEventListener('click', () => res(null)); }));
    if (!how) return false;
    if (how === 'demo') return this.grant({ tx: 'demo_' + Date.now().toString(36), item: item.id, yen: item.yen, provider: 'demo' });
    try {
      const r = await (await fetch(PAY_API + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: item.id, provider: how, back: location.href }) })).json();
      if (!r.url) { toast('決済を始められませんでした：' + esc(r.error || '')); return false; }
      Meta.S.payPending = { provider: how, sid: r.sid, item: item.id, at: Date.now() }; Meta.save();
      location.href = r.url;   // the provider's page; it comes back with ?pay=ok
    } catch (e) { toast('決済サーバーにつながりません'); }
    return false;
  },
  // after coming back from Stripe / PayPal
  async resume() {
    const q = new URLSearchParams(location.search), P = Meta.S.payPending;
    if (q.get('pay') === 'cancel') { delete Meta.S.payPending; Meta.save(); history.replaceState(null, '', location.pathname); toast('購入をやめました'); return; }
    if (q.get('pay') !== 'ok' && !P) return;
    const provider = q.get('provider') || (P && P.provider), sid = q.get('sid') || q.get('token') || (P && P.sid);
    history.replaceState(null, '', location.pathname);
    if (!sid || !PAY_API) return;
    try {
      const r = await (await fetch(`${PAY_API}/status?provider=${encodeURIComponent(provider)}&sid=${encodeURIComponent(sid)}`)).json();
      if (r.paid) { delete Meta.S.payPending; this.grant({ tx: r.tx, item: r.item, yen: r.yen, provider }); }
      else if (P && Date.now() - P.at > 3600e3) { delete Meta.S.payPending; Meta.save(); }
    } catch (e) {}
  },
  grant({ tx, item, yen, provider }) {
    const S = Meta.S;
    if (S.purchases.some(p => p.tx === tx)) return false;   // never twice
    const pack = KIN_PACKS.find(p => p.id === item), cos = COSTUMES.find(c => c.id === item);
    if (pack) S.kin.paid += pack.kin;
    if (cos) { S.kise.owned[cos.id] = 1; S.kise.on = cos.id; }
    S.purchases.push({ tx, id: item, yen, kin: pack ? pack.kin : 0, at: Date.now(), month: this.monthKey(), provider });
    Meta.save(); toast(pack ? `金箔 ${pack.kin}枚 を受け取った` : `「${esc(cos.n)}」を手に入れた`);
    if (App.cur) App.show(App.cur);
    return true;
  },
};
const LEGAL = `<details open><summary>特定商取引法に基づく表記（デモ）</summary><p>販売事業者・所在地・連絡先・返品についてなどは、本番公開時に記載します。デモ版では実際の販売は行いません。</p></details>
  <details><summary>資金決済法に基づく表示（デモ）</summary><p>購入した金箔は前払式支払手段にあたります（プレイでもらった金箔とは区別して管理し、もらった分から先に使われます）。発行者・支払可能金額・有効期限・苦情窓口などは本番公開時に記載します。</p></details>
  <details><summary>利用規約の要点</summary><p>アカウント・兵・金箔を現金や他サービスと交換すること（RMT）は禁止です。</p></details>`;

const App = {
  lang: 'ja', cur: null, scene: 'title', sceneArg: null, sel: null,
  go(name, arg) {
    if (this.busy) return;
    this.busy = true;
    wipe(() => { this.show(name, arg); }, () => { this.busy = false; });
  },
  show(name, arg) {
    this.cur = name;
    const battle = name === 'battle';
    document.getElementById('scr-battle').classList.toggle('hide', !battle);
    document.body.classList.toggle('in-battle', battle);
    bgc.classList.toggle('hide', battle || name === 'map');
    root.classList.toggle('hide', battle);
    root.innerHTML = '';
    if (!battle) { const v = this.views[name](arg); root.innerHTML = `<section class="scr scr-${name}">${v}</section>`; this.bind(); addRuby(root); }
    if (name === 'home') resetWalkers();
    if (!battle) this.frame(0);
  },
  refresh(name) { const y = (root.querySelector('.scr') || {}).scrollTop; this.show(name); const sc = root.querySelector('.scr'); sc.style.animation = 'none'; },
  bind() {
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.stopPropagation(); if (b.dataset.go === 'home') this.formBack = 'home'; this.go(b.dataset.go, b.dataset.arg); });
    root.querySelectorAll('canvas[data-unit]').forEach(c => {
      const k = c.dataset.unit, cx = c.getContext('2d');
      cx.clearRect(0, 0, c.width, c.height);
      const sc = +c.dataset.sc || 1.9;
      G.t = 0;
      bigUnit(cx, fakeUnit(k, c.width / 2, c.height - 8), sc);
    });
    const h = this.handlers[this.cur]; if (h) h.call(this);
  },
  frame(dt) {
    bgT += dt;
    if ((this._kt = (this._kt || 0) + dt) > 1) { this._kt = 0; const e = document.querySelector('[data-kinext]'); if (e) { if (Meta.ki() >= kiMax()) this.show(this.cur); else e.textContent = fmtSec(Meta.kiNext()); } }
    if (this.cur === 'battle' || !this.cur || this.cur === 'map') return;
    const keepT = G.t;
    sceneFor(this.cur)(bg, dt);
    G.t = keepT;
  },

  views: {
    title() {
      return `<div class="title-wrap"><div class="logo"><h1><span>墨</span><span>守</span><span>絵</span><span>巻</span></h1><p>ぼ く し ゅ え ま き</p><span class="seal">描けば<br>守れる</span></div>
        <button class="tap" data-go="${Meta.S.intro ? 'home' : 'story'}" data-arg="intro">― 画面をタップ ―</button></div>`;
    },
    home() {
      const S = Meta.S;
      const nextSt = STAGES.find(s => !s.gaiden && !S.cleared[s.id] && (!s.need || S.cleared[s.need]));
      const ban = BANNERS.find(b => b.limited);
      return `<header class="hdr home-hdr"><div class="brand"><span class="seal sm">墨守<br>絵巻</span><b>コマの画室</b><button class="rank" data-go="koma"><img src="assets/img/icon-rank.webp">絵師ランク <b>${S.rank.lv}</b><i style="--w:${Math.round(S.rank.xp / RANK_XP(S.rank.lv) * 100)}%"></i></button></div>${curHTML()}</header>
        <button class="koma-talk" data-talk>${esc(komaTalk())}</button>
        ${ban && featOpen('gacha') ? `<button class="home-ban" data-go="gacha"><img src="assets/img/${ban.img}.webp"><span><em>開催中</em>${ban.name}<small>${ban.feat.map(k => DEFS[k].name).join('・')}が目玉</small></span></button>` : ''}
        <nav class="home-nav">${homeNav()}        </nav>
        <button class="ghost home-title" data-go="title">タイトルへ</button>`;
    },
    chapters() {
      const S = Meta.S, open = c => !c.need || S.cleared[c.need], ofCh = id => STAGES.filter(s => s.ch === id && !s.gaiden);
      const card = c => { const st = ofCh(c.id), done = st.filter(s => S.cleared[s.id]).length, tre = st.filter(s => S.ura[s.id]).length, tot = st.filter(s => TREASURE[s.id]).length;
        return `<button class="chc ${c.extra ? 'extra' : ''}" data-chap="${c.id}" style="background-image:url(assets/img/${c.map}.webp)"><span class="chc-t">${esc(c.name)}</span><span class="chc-s">${done ? `${done} / ${st.length} 頁` : 'まだ開いていない頁'}${tot ? `　お宝 ${tre}/${tot}` : ''}</span>${done >= st.length ? '<em>踏破</em>' : ''}</button>`; };
      const main = CHAPTERS.filter(c => !c.extra), shown = main.filter(open), nextLocked = main.find(c => !open(c));
      const ex = CHAPTERS.find(c => c.extra), gOpen = STAGES.filter(s => s.gaiden && S.cleared[s.need]);
      const cards = shown.map(card).join('')
        + (nextLocked ? '<div class="chc lock"><span class="chc-t">？？？</span><span class="chc-s">この先にも、絵巻が続いている</span></div>' : '')
        + (ex && open(ex) ? card(ex) : ex && (S.cleared['1-36'] ? '<div class="chc lock extra"><span class="chc-t">？？？</span><span class="chc-s">夜にだけ、何かが開くらしい</span></div>' : ''))
        + (gOpen.length ? `<button class="chc gai" data-chap="g" style="background-image:url(assets/img/bg-g1.webp)"><span class="chc-t">外伝</span><span class="chc-s">色の眠る場所 ・ ${gOpen.length}か所</span></button>` : '');
      return `${header('絵巻をえらぶ', 'home')}<div class="ch-wrap">${cards}</div>`;
    },
    map() {
      const S = Meta.S, cid = App.chap || 1, open0 = st => !st.need || S.cleared[st.need];
      const chap = cid === 'g' ? { id: 'g', name: '外伝', map: 'bg-g1' } : CHAPTERS.find(c => c.id === cid);
      const all = STAGES.filter(s => cid === 'g' ? s.gaiden : s.ch === cid && !s.gaiden);
      // visible: cleared + open pages, then one veiled page so you know the scroll goes on
      const vis = []; for (const st of all) { if (S.cleared[st.id] || open0(st)) vis.push(st); else { if (cid !== 'g') vis.push(Object.assign({ veil: true }, st)); break; } }
      let sel = vis.find(s => s.id === App.sel && !s.veil) || vis.filter(s => !s.veil && !S.cleared[s.id]).pop() || vis.filter(s => !s.veil).pop();
      App.sel = sel.id;
      const nodes = vis.map((st, i) => {
        const x = 140 + i * 150, y = 50 + Math.sin(i * .9) * 16;
        if (st.veil) return `<div class="pg veil" style="left:${x}px;top:${y}%"><span class="dot">？</span></div>`;
        const t = TREASURE[st.id];
        return `<button class="pg ${S.cleared[st.id] ? 'done' : 'next'} ${st.key ? 'key' : ''} ${st.id === sel.id ? 'on' : ''}" style="left:${x}px;top:${y}%" data-pick="${st.id}">
          <span class="dot">${st.gaiden ? '外' : st.n}</span><span class="lbl">${esc(st.name)}</span>${t ? `<img class="pg-t ${S.ura[st.id] ? 'got' : ''}" src="assets/img/${t.img}.webp">` : ''}${st.rule ? `<i class="pg-r">${RULES[st.rule].n}</i>` : ''}</button>`;
      }).join('');
      const w = 280 + vis.length * 150;
      return `${header(esc(chap.name), 'chapters')}
        <div class="emaki" style="background-image:url(assets/img/${chap.map}.webp)"><div class="emaki-scroll"><div class="emaki-strip" style="width:${w}px"><svg class="emaki-path" width="${w}" height="100%" preserveAspectRatio="none"></svg>${nodes}</div></div></div>
        <aside class="st-sheet">${sheetHTML(sel)}</aside>`;
    },
    form() {
      const S = Meta.S;
      const slots = Array.from({ length: 10 }, (_, i) => S.form[i]
        ? `<button class="slot" data-rm="${S.form[i]}"><img src="${Meta.art(S.form[i], 'p')}"><span>${DEFS[S.form[i]].cost}</span></button>`
        : `<div class="slot empty"></div>`).join('');
      const list = ROSTER.map(k => {
        if (!Meta.unlocked(k)) return DEFS[k].gacha ? '' : `<div class="ro lock"><div class="ro-n">？？？</div><small>まだ描けない</small></div>`;
        const inF = S.form.includes(k);
        return `<button class="ro ${inF ? 'in' : ''}" data-add="${k}">${rarTag(k)}<img class="ro-art" src="${Meta.art(k)}">
          <div class="ro-n">${esc(Meta.name(k))}</div><small>墨 ${DEFS[k].cost}　${esc(DEFS[k].abil || '')}</small>${inF ? '<span class="stamp">出陣</span>' : ''}</button>`;
      }).join('');
      const act = activeCombos(), own = c => c.u.every(k => Meta.unlocked(k) || S.zukan[k]);
      const cmb = COMBOS.map(c => { const on = act.includes(c), known = c.u.every(k => Meta.unlocked(k));
        return `<div class="cmb ${on ? 'on' : ''} ${known ? '' : 'far'}"><div class="cmb-u">${c.u.map(k => `<img class="${S.form.includes(k) ? 'in' : ''}" src="assets/img/p-${k}.webp" style="${Meta.unlocked(k) ? '' : 'filter:brightness(0) opacity(.5)'}">`).join('')}</div><div><b>${c.n}</b><small>${c.d}</small></div></div>`; }).join('');
      return `${header('編成', App.formBack || 'home')}
        <div class="form-wrap"><div class="slots">${slots}</div><p class="hint">兵をタップして編成に入れる／外す（最大10）。並び順が戦闘のボタン順になる。</p>
        <div class="form-cols"><div class="roster">${list}</div>
        <aside class="cmbs"><h3>連携　<small>いっしょに編成すると発動（${act.length}）</small></h3>${cmb}</aside></div></div>`;
    },
    units() {
      const S = Meta.S, tabs = [['B', '基本の兵', k => !DEFS[k].gacha], ['R', '良筆', k => DEFS[k].rar === 'R'], ['SR', '名筆', k => DEFS[k].rar === 'SR'], ['UR', '神筆', k => DEFS[k].rar === 'UR']];
      const has = f => ROSTER.some(k => f(k) && Meta.unlocked(k));
      const tab = tabs.find(t => t[0] === App.utab && has(t[2])) || tabs[0]; App.utab = tab[0];
      const keys = ROSTER.filter(tab[2]).filter(k => Meta.unlocked(k) || !DEFS[k].gacha);
      const panels = keys.map(k => `<section class="upanel ${Meta.unlocked(k) ? '' : 'lock'}" data-up="${k}">${Meta.unlocked(k) ? unitPanel(k) : '<div class="up-lock"><span>？</span>絵巻を進めると、ここに兵が描かれる</div>'}</section>`).join('');
      return `${header('兵の強化', 'home')}
        <div class="utabs">${tabs.filter(t => has(t[2])).map(t => `<button class="${t === tab ? 'on' : ''} t-${t[0]}" data-utab="${t[0]}">${t[1]}</button>`).join('')}</div>
        <div class="urow">${panels}</div>`;
    },
    base() {
      const S = Meta.S;
      return `${header('硯楼', 'home')}<div class="base-wrap">${Object.entries(UPS).map(([k, u]) => {
        const l = S.up[k], c = Meta.upCost(k);
        return `<div class="up"><div><b>${u.n}</b> <small>Lv ${l}/${UP_MAX}</small><div class="ud">${u.d} +${u.per}（いま +${l * u.per}）</div></div>
          <button class="go" data-up="${k}" ${l >= UP_MAX || S.zeni < c ? 'disabled' : ''}>${l >= UP_MAX ? '最大' : `強化　絵銭 ${c}`}</button></div>`;
      }).join('')}<p class="hint">「墨をする」は出陣ごとにLv1から。</p></div>`;
    },
    gacha() {
      const S = Meta.S, b = BANNERS.find(x => x.id === App.ban) || BANNERS[0]; App.ban = b.id;
      const n10 = b.limited ? 11 : 10, kin = Meta.kin();
      return `${header('絵巻くじ', 'home')}
        <div class="gacha-wrap">
          <aside class="ban-list">${BANNERS.map(x => `<button class="ban-tab ${x.id === b.id ? 'on' : ''}" data-ban="${x.id}"><img src="assets/img/${x.img}.webp"><span><b>${x.name}</b><small>${x.until}</small></span>${x.limited ? '<em>限定</em>' : ''}</button>`).join('')}
            <button class="ban-tab kinbuy" data-go="kin"><img src="assets/img/icon-kinpaku.webp"><span><b>金箔を手に入れる</b><small>所持 ${kin}</small></span></button></aside>
          <section class="ban-main">
            <div class="ban-art" style="background-image:url(assets/img/${b.img}.webp)">
              <div class="ban-feat">${b.feat.map(k => `<div class="bf"><img src="assets/img/f-${k}.webp"><span>${rarTag(k)}${DEFS[k].name}${S.owned[k] ? '<em>所持</em>' : ''}</span></div>`).join('')}</div>
              <div class="ban-title"><b>${b.name}</b><small>${b.until}</small></div>
            </div>
            <p class="ban-d">${b.d}　神筆 ${RATES.UR}%（目玉の2体だけ）・名筆 ${RATES.SR}%・良筆 ${RATES.R}%</p>
            <div class="ban-btns">
              ${!S.gfirst ? `<button class="go red" data-pull="1" data-first="1"><small>初回限定 ・ 半額</small><span>1回　<img src="assets/img/icon-kinpaku.webp">${G_FIRST}</span></button>` : `<button class="go" data-pull="1" ${kin < G_COST ? 'disabled' : ''}><small>単発</small><span>1回　<img src="assets/img/icon-kinpaku.webp">${G_COST}</span></button>`}
              <button class="go red" data-pull="${n10}" ${kin < G_COST10 ? 'disabled' : ''}><small>${b.limited ? '期間限定 11回 ・ ' : ''}名筆以上 1体確定</small><span>${n10}連　<img src="assets/img/icon-kinpaku.webp">${G_COST10}</span></button>
            </div>
            ${S.pool.length ? `<button class="go pool-btn" data-go="pool">受け取り箱（${S.pool.length}）</button>` : ''}<div class="ban-links"><button data-rates>提供割合</button><button data-legal>特定商取引法に基づく表記</button><button data-legal>資金決済法に基づく表示</button></div>
          </section></div>`;
    },
    gdraw() {
      const R = App.gacha || [], best = R.some(r => r.seal === 'UR') ? 'UR' : R.some(r => r.seal === 'SR') ? 'SR' : 'R';
      const tile = (r, i) => `<button class="gs s-${r.seal}" data-gi="${i}"><span class="gs-roll"><i class="gs-seal"></i></span><span class="gs-open"><img src="assets/img/f-${r.k}.webp"><b>${esc(DEFS[r.k].name)}</b>${rarTag(r.k)}${r.isNew ? '<em>NEW</em>' : ''}</span></button>`;
      return `<div class="gd-wrap g-${best} ${R.length > 1 ? 'multi' : 'single'}">
        <div class="gd-intro"><div class="gd-scroll s-${best}"><i></i><span></span></div><p>絵巻をひらく……</p></div>
        <div class="gd-grid">${R.map(tile).join('')}</div>
        <div class="gd-btns"><button class="sub" data-openall>${R.length > 1 ? 'ぜんぶ開く' : '開く'}</button><button class="go red hide" data-go="pool">受け取り箱へ</button></div>
        <div class="gd-flash"></div></div>`;
    },
    pool() {
      const S = Meta.S;
      const rows = S.pool.map(p => { const d = DEFS[p.k], own = S.owned[p.k], u = Meta.unit(p.k);
        return `<div class="pi r-${d.rar}" data-pid="${p.id}"><img src="${own ? Meta.art(p.k, 'p') : `assets/img/p-${p.k}.webp`}"><div><b>${esc(d.name)}</b>${rarTag(p.k)}<small>${own ? `所持中 ・ ${FORM_LABEL[u.form]} Lv ${u.lv} → 受け取ると Lv+1` : '<em>NEW</em> 受け取ると仲間になる'}</small></div>
          <button class="sub sm" data-sell="${p.id}">絵銭 ${POOL_ZENI[d.rar]} に</button><button class="go sm" data-take="${p.id}">受け取る</button></div>`; }).join('');
      return `${header('受け取り箱', 'gacha')}<div class="pool-wrap">${S.pool.length ? `<div class="pool-top"><span>${S.pool.length}体 が待っている</span><button class="go" data-takeall>ぜんぶ受け取る</button></div><div class="pool-list">${rows}</div>` : '<p class="hint" style="text-align:center">受け取り箱は空です。</p><div class="res-btns"><button class="go" data-go="gacha">くじへもどる</button></div>'}</div>`;
    },
    zukan() {
      const S = Meta.S, tab = App.ztab || 'u', per = 9;
      const list = tab === 'u' ? ROSTER : tab === 'f' ? FOES : STAGES.filter(st => TREASURE[st.id]).map(st => st.id);
      const pages = Math.max(1, Math.ceil(list.length / per)), pg = Math.min(App.zpage || 0, pages - 1); App.zpage = pg;
      const sel = list.includes(App.zsel) ? App.zsel : list[pg * per];
      const cell = k => {
        if (tab === 't') { const t = TREASURE[k], got = S.ura[k]; return `<button class="zb ${got ? '' : 'no'} ${k === sel ? 'on' : ''}" data-zk="${k}"><img src="assets/img/${t.img}.webp"><b>${got ? esc(t.n) : '？？？'}</b></button>`; }
        const have = tab === 'u' ? S.zukan[k] : S.foes[k], img = tab === 'u' && have ? Meta.art(k, 'p') : `assets/img/p-${k}.webp`;
        const unc = have && !S.zclaim[(tab === 'f' ? 'f:' : '') + k];
        return `<button class="zb ${have ? '' : 'no'} ${k === sel ? 'on' : ''} ${tab === 'u' && DEFS[k].rar ? 'r-' + DEFS[k].rar : ''}" data-zk="${k}"><img src="${img}"><b>${have ? esc(tab === 'u' ? Meta.name(k) : DEFS[k].name) : '？？？'}</b>${unc ? '<em>!</em>' : ''}</button>`;
      };
      let detail;
      if (tab === 't') {
        const t = TREASURE[sel], st = STAGES.find(s => s.id === sel), got = S.ura[sel];
        detail = `<div class="zd-art t"><img src="assets/img/${t.img}.webp" class="${got ? '' : 'unk'}"></div><h2>${got ? esc(t.n) : '？？？'}</h2><div class="zd-sub">${esc(st.chName)} ・ ${esc(st.name)}</div>
          <p>${got ? `効果：${esc(t.d)}<br>裏の滲み「${esc(DEFS['ura_' + sel].name)}」から取り戻した。` : S.cleared[sel] ? 'この頁に、ごくまれに裏の滲みが現れる。' : 'まだ踏破していない頁。'}</p>`;
      } else {
        const have = tab === 'u' ? S.zukan[k0(sel)] : S.foes[sel], ck = (tab === 'f' ? 'f:' : '') + sel, d = DEFS[sel];
        const reward = tab === 'u' ? (Meta.tier(sel) >= 2 ? 10 : 5) : 5;
        const claim = have && !S.zclaim[ck] ? `<button class="go red" data-claim="${ck}" data-n="${reward}"><img src="assets/img/icon-kinpaku.webp">金箔 ${reward} をもらう</button>` : have ? '<div class="zd-got">受け取り済み</div>' : '';
        if (!have) detail = `<div class="zd-art"><img src="assets/img/${tab === 'u' ? 'p' : 'p'}-${sel}.webp" class="unk"></div><h2>？？？</h2><p>${tab === 'u' ? (d.gacha ? '絵巻くじで出会えるかもしれない。' : '絵巻を進めると加わる。') : 'まだ出会っていない。'}</p>`;
        else if (tab === 'u') {
          const f = Meta.unit(sel).form;
          detail = `<div class="zd-art"><img src="${Meta.art(sel, 'f')}"></div><h2>${esc(Meta.name(sel))} ${rarTag(sel)}</h2><div class="zd-sub">${FORM_LABEL[f]}　${esc(d.abil || '')}</div>
            <p>${(LORE[sel] || []).slice(0, f).map(esc).join('<br>')}</p>${f < 3 ? '<p class="zd-more">……つづきは、進化すると読める。</p>' : ''}${claim}`;
        } else {
          const [ate, story] = FOE_LORE[sel];
          detail = `<div class="zd-art foe"><img src="assets/img/f-${sel}.webp"></div><h2>${esc(d.name)}</h2><div class="zd-sub">喰った絵：${esc(ate)}${d.traits.length ? `　<i class="rar r-F">${d.traits.join('・')}</i>` : ''}</div><p>${esc(story)}</p>${claim}`;
        }
      }
      const tabs = [['u', '兵', ROSTER.filter(k => S.zukan[k]).length + '/' + ROSTER.length], ['f', '滲み', FOES.filter(k => S.foes[k]).length + '/' + FOES.length], ['t', 'お宝', Object.keys(S.ura).length + '/' + Object.keys(TREASURE).length]];
      return `${header('図鑑', 'home')}<div class="book-wrap"><div class="book">
        <div class="bm">${tabs.map(([k, n, c]) => `<button class="${k === tab ? 'on' : ''}" data-zt="${k}">${n}<small>${c}</small></button>`).join('')}</div>
        <div class="bpage left"><div class="zgrid">${list.slice(pg * per, pg * per + per).map(cell).join('')}</div>
          <div class="bnav"><button data-zp="-1" ${pg ? '' : 'disabled'}>◀</button><span>${pg + 1} / ${pages}</span><button data-zp="1" ${pg < pages - 1 ? '' : 'disabled'}>▶</button></div></div>
        <div class="bpage right"><div class="zdetail">${detail}</div></div>
      </div></div>`;
    },
    koma() {
      const S = Meta.S, r = S.rank, cur = S.waza || 'ichi', c = Meta.costume();
      const waza = WAZA.map(w => r.lv >= w.rank ? `<button class="wz ${w.id === cur ? 'on' : ''}" data-waza="${w.id}"><b>${w.n}</b><small>${esc(w.d)}</small>${w.id === cur ? '<em>使用中</em>' : ''}</button>`
        : `<div class="wz lock"><b>？？？</b><small>ランク ${w.rank} で覚える</small></div>`).filter((h, i, a) => !h.includes('lock') || a.findIndex(x => x.includes('lock')) === i).join('');
      const next = RANK_GIFTS.find(([n]) => n > r.lv);
      return `${header('コマ', 'home')}<div class="koma-wrap">
        <div class="koma-fig"><img src="assets/img/${c.id}.webp"></div>
        <div class="koma-side">
          <div class="koma-card"><h2>見習い絵師　コマ</h2>
            <div class="krank"><img src="assets/img/icon-rank.webp"><span>絵師ランク <b>${r.lv}</b></span><div class="kxp"><i style="--w:${Math.round(r.xp / RANK_XP(r.lv) * 100)}%"></i></div><small>あと ${RANK_XP(r.lv) - r.xp}</small></div>
            <div class="kstat"><span>気力の上限<b>${kiMax()}</b></span><span>大筆の威力<b>+${Math.round(rankCannon(r.lv) * 100)}%</b></span><span>着ているもの<b>${esc(c.n)}</b></span></div>
            ${next ? `<div class="knext">次のランク ${next[0]} で：${esc(next[1])}</div>` : ''}
            <p class="dsm">出陣するたびに経験がたまる。勝つと多めにたまる。</p></div>
          <h3 class="wz-h">大筆の筆技　<small>ひとつ選んで戦う</small></h3><div class="wz-list">${waza}</div>
        </div></div>`;
    },
    kise() {
      const S = Meta.S, sel = COSTUMES.find(c => c.id === App.kiseSel) || Meta.costume(); App.kiseSel = sel.id;
      const howTxt = c => { const [h, n] = c.how.split(':'); return { start: '最初から', rank: `絵師ランク ${n} で`, zukan: `図鑑を ${n} 埋めると`, treasure: `お宝を ${n} 集めると`, kin: `金箔 ${n}`, shop: `ショップ限定 ¥${(+n).toLocaleString()}` }[h]; };
      const cards = COSTUMES.map(c => { const own = S.kise.owned[c.id];
        return `<button class="kc r-${c.rar} ${c.id === sel.id ? 'sel' : ''} ${own ? '' : 'no'}" data-kc="${c.id}"><img src="assets/img/${c.id}.webp"><i class="krar" style="background:${KRAR[c.rar].c}">${KRAR[c.rar].n}</i>${S.kise.on === c.id ? '<em>着ている</em>' : ''}<b>${esc(c.n)}</b></button>`; }).join('');
      const own = S.kise.owned[sel.id], [how, n] = sel.how.split(':');
      let act;
      if (own) act = S.kise.on === sel.id ? '<button class="go" disabled>着ている</button>' : `<button class="go" data-wear="${sel.id}">着る</button>`;
      else if (how === 'kin') act = `<button class="go red" data-buyk="${sel.id}" ${Meta.kin() < +n ? 'disabled' : ''}>金箔 ${n} で手に入れる</button>`;
      else if (how === 'shop') act = `<button class="go red" data-shop="${sel.id}">¥${(+n).toLocaleString()} で手に入れる</button>`;
      else act = `<div class="kc-how">${howTxt(sel)}手に入る</div>`;
      return `${header('着せ替え', 'home')}<div class="kise-wrap">
        <div class="kise-view r-${sel.rar}"><img src="assets/img/${sel.id}.webp"></div>
        <div class="kise-side"><div class="kise-info"><h2><i class="krar" style="background:${KRAR[sel.rar].c}">${KRAR[sel.rar].n}</i>${esc(sel.n)}</h2>
          ${sel.limited ? `<div class="kc-lim">${sel.limited}</div>` : ''}<div class="kc-eff">${esc(sel.d)}</div><div class="kc-how2">${howTxt(sel)}</div>
          <div class="kc-act">${act}</div><p class="dsm">効果は着ている1着ぶんだけ。どれもほんの少しだけ助けになる。</p></div>
          <div class="kc-list">${cards}</div></div></div>`;
    },
    kin() {
      const S = Meta.S;
      return `${header('金箔', 'gacha')}<div class="kin-wrap"><p class="demo">デモ決済 ・ 実際には請求されません</p>
        <div class="packs">${KIN_PACKS.map(p => `<button class="pack" data-pack="${p.id}"><img src="assets/img/icon-kinpaku.webp"><b>金箔 ${p.kin}</b><span>¥${p.yen.toLocaleString()}</span></button>`).join('')}</div>
        <p class="hint">所持 ${Meta.kin()} ・ 今月のご利用額 ¥${Pay.spent().toLocaleString()}${S.age && S.age !== 'adult' ? ` ／ 上限 ¥${AGE_CAPS[S.age].toLocaleString()}` : ''}</p>
        <div class="legal">${LEGAL}</div></div>`;
    },
    story(kind) {
      const st = STAGES.find(s => s.id === App.storyStage);
      const lines = kind === 'intro' ? INTRO : kind === 'post' ? st.post : st.pre;
      const ch = (st && CHAPTERS.find(c => c.id === st.ch)) || CHAPTERS[0], first = st && !st.gaiden && st.n === 1 && kind === 'pre';
      const title = kind === 'intro' ? CHAPTERS[0].name : kind === 'post' ? ch.name.split('　')[0] + '　了' : (first ? ch.name + '　―　' : '') + st.name;
      App.storyLines = lines; App.storyI = 0; App.storyKind = kind;
      App.storyBg = kind === 'intro' ? 'bg-story1' : kind === 'post' ? ch.end : first ? ch.story : st.bg;
      return `<div class="story-wrap"><div class="st-title">${esc(title)}</div><img class="st-koma" src="assets/img/${Meta.costume().id}.webp"><img class="st-other hide"><div class="st-box"><div class="st-name hide"></div><p class="st-text"></p><span class="st-next">▼</span></div><button class="skip">とばす</button></div>`;
    },
    result() {
      const r = App.lastResult, pct = Math.round(r.pct * 100), prev = Math.round(r.prevBest * 100);
      const btns = r.win
        ? `<button class="go" data-go="${r.next}" ${r.next === 'story' ? 'data-arg="post"' : ''}>${r.next === 'story' ? 'つづきを読む' : '絵巻へもどる'}</button>`
        : `<button class="sub" data-go="units">兵の強化</button><button class="sub" data-go="form">編成</button><button class="go red" data-retry="1">もう一度挑む<small><img src="assets/img/icon-kiryoku.webp">${r.stage.ki}</small></button><button class="sub" data-go="map">絵巻へ</button>`;
      return `<div class="res-wrap ${r.win ? 'win' : 'lose'}"><h1>${r.win ? '頁を守った' : '頁が滲みに沈んだ'}</h1><div class="res-st">${esc(r.stage.name)}</div>
        <div class="res-card">
          ${r.win ? '' : `<div class="res-bar"><span>敵陣を削った</span><div class="bar"><i class="prev" style="--w:${prev}%"></i><i style="--w:${pct}%"></i></div><b>${pct}%</b>${r.record ? '<em class="new">自己ベスト</em>' : ''}</div>`}
          <div class="res-tiles">${r.lines.map(([a, b, im, big], i) => `<div class="rt ${big === 2 ? 'big' : big ? 'hl' : ''}" style="animation-delay:${.15 + i * .12}s">${im ? `<img src="assets/img/${im}.webp">` : ''}<small>${esc(a)}</small><b>${esc(b)}</b></div>`).join('')}</div>
          ${r.advice ? `<div class="advice"><img src="assets/img/${Meta.costume().id}.webp"><p><b>コマの気づき</b>${esc(r.advice)}</p></div>` : ''}
        </div>
        <div class="res-btns">${btns}</div></div>`;
    },
  },

  handlers: {
    chapters() { root.querySelectorAll('[data-chap]').forEach(b => b.onclick = () => { const v = b.dataset.chap; this.chap = /^\d+$/.test(v) ? +v : v; this.sel = null; this.go('map'); }); },
    map() {
      const sc = root.querySelector('.emaki-scroll'), on = root.querySelector('.pg.on');
      if (on) sc.scrollLeft = on.offsetLeft - sc.clientWidth / 2;
      const pts = [...root.querySelectorAll('.pg')].map(e => [e.offsetLeft, e.offsetTop]), svg = root.querySelector('.emaki-path');
      if (pts.length > 1) svg.innerHTML = `<path d="M${pts.map(p => p.join(' ')).join(' L')}" />`;
      sc.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { sc.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      root.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
        this.sel = b.dataset.pick;
        root.querySelectorAll('.pg.on').forEach(e => e.classList.remove('on')); b.classList.add('on');
        root.querySelector('.st-sheet').innerHTML = sheetHTML(STAGES.find(s => s.id === this.sel)); this.bindSheet(); addRuby(root.querySelector('.st-sheet'));
      });
      this.bindSheet();
    },
    gacha() {
      root.querySelectorAll('[data-ban]').forEach(b => b.onclick = () => { this.ban = b.dataset.ban; this.show('gacha'); });
      root.querySelectorAll('[data-pull]').forEach(b => b.onclick = () => {
        const ban = BANNERS.find(x => x.id === this.ban), n = +b.dataset.pull, first = !!b.dataset.first;
        const cost = first ? G_FIRST : n === 1 ? G_COST : G_COST10;
        dialog(`<h3>${ban.name}</h3><p>${first ? '初回限定・半額で ' : ''}${n}回引きます。<br>金箔 <b>${cost}</b> を使います（所持 ${Meta.kin()}）</p><div class="drow"><button class="ghostb" data-close>やめる</button><button class="go red" data-ok>引く</button></div>`,
          (el, close) => el.querySelector('[data-ok]').onclick = () => { close(); const r = pullGacha(ban, n, first); if (r) { this.gacha = r; this.go('gdraw'); } else toast('金箔が足りない'); });
      });
      root.querySelector('[data-rates]').onclick = () => dialog(ratesHTML(BANNERS.find(x => x.id === this.ban)) + '<div class="drow"><button class="sub" data-close>とじる</button></div>');
      root.querySelectorAll('[data-legal]').forEach(b => b.onclick = () => dialog(`<h3>表記</h3>${LEGAL}<div class="drow"><button class="sub" data-close>とじる</button></div>`));
    },
    home() {
      const t = root.querySelector('[data-talk]');
      t.onclick = () => { if (App.komaAct) { App.komaAct.k = 'hop'; App.komaAct.t = 0; } t.textContent = komaTalk(); t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); };
    },
    koma() { root.querySelectorAll('[data-waza]').forEach(b => b.onclick = () => { Meta.S.waza = b.dataset.waza; Meta.save(); this.refresh('koma'); toast('筆技を持ち替えた'); }); },
    kise() {
      root.querySelectorAll('[data-kc]').forEach(b => b.onclick = () => { this.kiseSel = b.dataset.kc; this.show('kise'); });
      const w = root.querySelector('[data-wear]');
      if (w) w.onclick = () => { Meta.S.kise.on = w.dataset.wear; Meta.save(); this.show('kise'); toast('着替えた'); };
      const bk = root.querySelector('[data-buyk]');
      if (bk) bk.onclick = () => {
        const c = COSTUMES.find(x => x.id === bk.dataset.buyk), n = +c.how.split(':')[1];
        dialog(`<h3>${esc(c.n)}</h3><p>金箔 <b>${n}</b> を使って手に入れます。<br><small>所持 ${Meta.kin()}</small></p><div class="drow"><button class="ghostb" data-close>やめる</button><button class="go red" data-ok>手に入れる</button></div>`,
          (el, close) => el.querySelector('[data-ok]').onclick = () => {
            if (Meta.spendKin(n)) { Meta.S.kise.owned[c.id] = 1; Meta.S.kise.on = c.id; Meta.save(); toast(`「${esc(c.n)}」を手に入れた`); }
            close(); this.show('kise');
          });
      };
      const sh = root.querySelector('[data-shop]');
      if (sh) sh.onclick = async () => { const c = COSTUMES.find(x => x.id === sh.dataset.shop); await Pay.buy({ id: c.id, yen: +c.how.split(':')[1], label: `着せ替え「${c.n}」` }); };
    },
    gdraw() {
      const R = this.gacha || [], wrap = root.querySelector('.gd-wrap'), flash = root.querySelector('.gd-flash');
      let opened = 0, busy = false;
      const done = () => { root.querySelector('[data-openall]').classList.add('hide'); root.querySelector('[data-go="pool"]').classList.remove('hide'); };
      const open = (i, slow) => new Promise(res => {
        const el = root.querySelector(`[data-gi="${i}"]`), r = R[i];
        if (!el || el.classList.contains('open')) return res();
        const reveal = () => {
          el.classList.add('open', 'r-' + r.rar);
          if (r.rar === 'UR') { flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }
          if (++opened >= R.length) done();
          setTimeout(res, slow ? (r.rar === 'UR' ? 1300 : r.rar === 'SR' ? 650 : 330) : 0);
        };
        if (r.seal !== r.rar) { el.classList.add('upg'); setTimeout(() => { el.classList.replace('s-' + r.seal, 's-' + r.rar); setTimeout(reveal, 450); }, 700); }
        else if (r.rar === 'UR' && slow) { el.classList.add('shake'); setTimeout(reveal, 900); }
        else reveal();
      });
      const intro = () => { wrap.classList.add('ready'); };
      setTimeout(intro, 1700);
      root.querySelector('.gd-intro').onclick = intro;
      root.querySelectorAll('[data-gi]').forEach(b => b.onclick = () => { if (wrap.classList.contains('ready') && !busy) open(+b.dataset.gi, true); });
      root.querySelector('[data-openall]').onclick = async () => {
        if (busy) return; busy = true; intro();
        for (let i = 0; i < R.length; i++) await open(i, true);
        busy = false;
      };
    },
    pool() {
      const take = id => { const r = takePooled(id); if (r) toast(`${esc(DEFS[r.k].name)}：${esc(r.msg)}`); };
      root.querySelectorAll('[data-take]').forEach(b => b.onclick = () => { take(b.dataset.take); Meta.save(); prepBattle(); this.show('pool'); });
      root.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { const z = sellPooled(b.dataset.sell); toast(`絵銭 ${z} になった`); Meta.save(); this.show('pool'); });
      const all = root.querySelector('[data-takeall]');
      if (all) all.onclick = () => { for (const p of Meta.S.pool.slice()) takePooled(p.id); Meta.save(); prepBattle(); toast('ぜんぶ受け取った'); this.show('pool'); };
    },
    zukan() {
      root.querySelectorAll('[data-zt]').forEach(b => b.onclick = () => { this.ztab = b.dataset.zt; this.zpage = 0; this.zsel = null; this.show('zukan'); });
      root.querySelectorAll('[data-zk]').forEach(b => b.onclick = () => { this.zsel = b.dataset.zk; this.refresh('zukan'); });
      root.querySelectorAll('[data-zp]').forEach(b => b.onclick = () => { this.zpage = (this.zpage || 0) + +b.dataset.zp; this.zsel = null; const bk = root.querySelector('.book'); bk.classList.add(+b.dataset.zp > 0 ? 'flipn' : 'flipp'); setTimeout(() => this.refresh('zukan'), 220); });
      const c = root.querySelector('[data-claim]');
      if (c) c.onclick = () => { Meta.S.zclaim[c.dataset.claim] = 1; Meta.S.kin.free += +c.dataset.n; Meta.save(); toast(`金箔 ${c.dataset.n} を受け取った`); this.refresh('zukan'); };
    },
    kin() { root.querySelectorAll('[data-pack]').forEach(b => b.onclick = async () => { { const p = KIN_PACKS.find(p => p.id === b.dataset.pack); if (await Pay.buy({ id: p.id, yen: p.yen, label: `金箔 ${p.kin}枚` })) this.show('kin'); } }); },
    form() {
      root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
        const k = b.dataset.add, f = Meta.S.form;
        if (f.includes(k)) f.splice(f.indexOf(k), 1); else if (f.length < 10) f.push(k);
        Meta.save(); this.show('form');
      });
      root.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const f = Meta.S.form; f.splice(f.indexOf(b.dataset.rm), 1); Meta.save(); this.show('form'); });
    },
    units() {
      root.querySelectorAll('[data-utab]').forEach(b => b.onclick = () => { this.utab = b.dataset.utab; this.refresh('units'); });
      const row = root.querySelector('.urow');
      row.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      const redraw = (k, fx) => { const sec = root.querySelector(`[data-up="${k}"]`); sec.innerHTML = unitPanel(k); bindPanel(sec); addRuby(sec); root.querySelector('header .cur').outerHTML = curHTML(); if (fx) { sec.classList.remove('flash'); void sec.offsetWidth; sec.classList.add('flash'); } };
      const bindPanel = sec => {
        const lv = sec.querySelector('[data-lv]');
        if (lv) lv.onclick = () => {
          const k = lv.dataset.lv, u = Meta.unit(k), c = Meta.lvCost(k);
          if (Meta.S.zeni < c || u.lv >= Meta.lvCap(k)) return;
          Meta.S.zeni -= c; u.lv++;
          let evolved = false;
          if (u.form === 1 && u.lv >= FORM_CAP[1]) { u.form = 2; u.lv = 1; evolved = true; }
          Meta.save(); prepBattle(); redraw(k, evolved);
          if (evolved) toast(`二形「${esc(FORM_NAME[k][0])}」に進化した！`);
        };
        const ev = sec.querySelector('[data-evo3]');
        if (ev) ev.onclick = () => {
          const k = ev.dataset.evo3, u = Meta.unit(k), p = evoPig(k), n = Meta.evo3Need();
          if (u.form !== 2 || u.lv < FORM_CAP[2] || Meta.S.pig[p] < n) return;
          Meta.S.pig[p] -= n; u.form = 3; u.lv = 1; Meta.save(); prepBattle(); redraw(k, true);
          toast(`三形「${esc(FORM_NAME[k][1])}」に描き直した！`);
        };
      };
      root.querySelectorAll('.upanel:not(.lock)').forEach(bindPanel);
    },
    base() {
      root.querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
        const k = b.dataset.up, c = Meta.upCost(k);
        if (Meta.S.zeni < c || Meta.S.up[k] >= UP_MAX) return;
        Meta.S.zeni -= c; Meta.S.up[k]++; UPS[k].apply(Meta.S.up[k]); Meta.save(); this.show('base');
      });
    },
    story() {
      const p = root.querySelector('.st-text');
      const nm = root.querySelector('.st-name'), other = root.querySelector('.st-other'), koma = root.querySelector('.st-koma');
      const step = () => {
        if (this.storyI >= this.storyLines.length) return finishStory();
        const line = this.storyLines[this.storyI++], [sp, t] = line.includes('|') ? line.split('|') : ['', line];
        nm.textContent = sp; nm.classList.toggle('hide', !sp);
        p.textContent = sp ? `「${t}」` : t; p.classList.toggle('narr', !sp); addRuby(p);
        const im = SPEAKER_IMG[sp];
        if (im) { other.src = `assets/img/${im}.webp`; other.classList.remove('hide'); }
        else if (sp === 'コマ') other.classList.add('hide');
        koma.classList.toggle('dim', !!im);
      };
      const finishStory = () => {
        const k = this.storyKind;
        if (k === 'intro') { Meta.S.intro = true; Meta.save(); this.go('home'); }
        else if (k === 'pre') { Meta.S.seen = Meta.S.seen || {}; Meta.S.seen[this.storyStage] = 1; Meta.save(); this.startBattle(STAGES.find(s => s.id === this.storyStage)); }
        else this.go('map');
      };
      step();
      root.querySelector('.scr-story').onclick = step;
      root.querySelector('.skip').onclick = e => { e.stopPropagation(); finishStory(); };
    },
    title() { root.querySelector('.scr-title').onclick = () => root.querySelector('.tap').click(); },
    result() {
      const r = root.querySelector('[data-retry]');
      if (r) r.onclick = () => { if (Meta.ki() < this.stage.ki) return toast(`気力が足りない（あと ${fmtSec(Meta.kiNext())} で 1 回復）`); this.startBattle(this.stage); };
    },
  },

  bindSheet() {
      const hy = root.querySelector('[data-haya]');
      if (hy) hy.onchange = () => { Meta.S.useHaya = hy.checked; Meta.save(); };
      const bh = root.querySelector('[data-buyhaya]'); if (bh) bh.onclick = e => { e.preventDefault(); e.stopPropagation(); dialog(`<h3>早筆札</h3><p>金箔 ${HAYA_PACK.kin} で早筆札を ${HAYA_PACK.n}枚 手に入れます。（所持 ${Meta.kin()}）<br><small>1枚で1戦だけ倍速。ログインで毎日 ${HAYA_DAILY}枚、初クリアと絵師ランクアップでも1枚もらえる。</small></p><div class="drow"><button class="ghostb" data-close>やめる</button><button class="go red" data-ok ${Meta.kin() < HAYA_PACK.kin ? 'disabled' : ''}>手に入れる</button></div>`,
        (el, close) => el.querySelector('[data-ok]').onclick = () => { if (Meta.spendKin(HAYA_PACK.kin)) { Meta.S.haya += HAYA_PACK.n; Meta.save(); } close(); this.show('map'); }); };
      root.querySelector('[data-sortie]').onclick = () => {
        const st = STAGES.find(s => s.id === this.sel);
        if (!Meta.S.form.length) return this.go('form');
        if (Meta.ki() < st.ki) return;
        this.storyStage = st.id;
        if (st.pre && !Meta.S.cleared[st.id] && !(Meta.S.seen || {})[st.id]) this.go('story', 'pre');
        else this.startBattle(st);
      };
      const rf = root.querySelector('[data-refill]');
      if (rf) rf.onclick = () => dialog(`<h3>気力を全回復</h3><p>金箔 ${KI_REFILL} を使って気力を ${kiMax()} にします。（所持 ${Meta.kin()}）</p><div class="drow"><button class="ghostb" data-close>やめる</button><button class="go red" data-ok ${Meta.kin() < KI_REFILL ? 'disabled' : ''}>回復する</button></div>`,
        (el, close) => el.querySelector('[data-ok]').onclick = () => { if (Meta.spendKin(KI_REFILL)) { Meta.S.ki = { v: kiMax(), t: Date.now() }; Meta.save(); } close(); this.show('map'); });
    root.querySelectorAll('.st-sheet [data-go]').forEach(b => b.onclick = e => { e.stopPropagation(); this.go(b.dataset.go); });
    this.formBack = 'map';
  },
  startBattle(st) {
    this.stage = st;
    Meta.ki(); Meta.S.ki.v -= st.ki;   // 気力
    this.fast = !!(Meta.S.useHaya && Meta.S.haya > 0);
    if (this.fast) Meta.S.haya--;
    Meta.save();
    this.go('battle');
    // build the battle after the wipe has covered the screen
    setTimeout(() => {
      const rule = st.rule, tier = k => Meta.tier(k);
      const deck = Meta.S.form.filter(k => rule === 'low' ? tier(k) === 1 : rule === 'cheap' ? DEFS[k].cost <= 200 : true).slice(0, rule === 'five' ? 5 : 10);
      DECK.splice(0, DECK.length, ...(deck.length ? deck : ['kami']));
      prepBattle();
      document.getElementById('cards').innerHTML = '';
      newGame(st); buildCards(); G.started = true; G.fast = this.fast;
      if (URA[st.id] && Meta.S.cleared[st.id] && !Meta.S.ura[st.id] && (Q.has('ura') || window.__ura || Math.random() < URA_P)) G.ura = { key: 'ura_' + st.id, at: Q.has('ura') || window.__ura ? 6 : rnd(30, 60) };
    }, 380);
  },
  result(win) {
    const st = this.stage, S = Meta.S, lines = [], g = G.stats, eb = G.bases[1];
    let next = 'map';
    const pct = win ? 1 : clamp(1 - eb.hp / eb.max, 0, 1), prevBest = S.best[st.id] || 0, record = !win && pct > prevBest + .005;
    S.tries[st.id] = (S.tries[st.id] || 0) + 1;
    S.best[st.id] = Math.max(prevBest, pct);
    const killZ = g.kills * 3;
    this.wasCleared = true;
    if (!win) {
      // losing is the normal loop: what you carry home scales with how far you pushed
      const z = Math.round(st.zeni * (.35 + .9 * pct)) + killZ;
      S.zeni += z;
      lines.push(['持ち帰った絵銭', `${z}`, 'icon-coin'], ['倒した滲み', `${g.kills}`, 'p-nijimi'], ['粘った時間', `${Math.floor(G.t / 60)}分${String(Math.floor(G.t % 60)).padStart(2, '0')}秒`, 'icon-kiryoku']);
    } else {
      const first = !S.cleared[st.id]; this.wasCleared = !first;
      S.cleared[st.id] = true; S.zeni += st.zeni + killZ;
      lines.push(['絵銭', `${st.zeni + killZ}`, 'icon-coin'], ['倒した滲み', `${g.kills}`, 'p-nijimi']);
      if (first && st.kin) { S.kin.free += st.kin; lines.push(['初クリア', `金箔 ${st.kin}`, 'icon-kinpaku', 1]); }
      if (st.drops) {
        let got = null;
        for (const [k, r] of st.drops) if (Math.random() < r * (S.ura.g1 ? 1.5 : 1)) { got = k; break; }
        if (!got && S.miss + 1 >= PITY) got = 'shu';
        if (got) { S.pig[got]++; S.miss = 0; lines.push(['色', `${PIG[got].n}`, 'icon-' + got, 1]); } else { S.miss++; lines.push(['色', `出ず（${S.miss}/${PITY}）`, 'icon-shu']); }
      }
      if (first) for (const k in UNLOCK) if (UNLOCK[k] === st.id) { lines.push(['新しい兵', `${DEFS[k].name}`, 'f-' + k, 2]); Meta.zukanAdd(k); if (S.form.length < 10) S.form.push(k); }
      if (first && st.post) { next = 'story'; this.storyStage = st.id; }
    }
    if (G.uraKilled && !S.ura[st.id]) {
      const sets0 = TSETS.filter(x => x.need.every(i => S.ura[i])).length;
      S.ura[st.id] = 1; lines.push(['お宝', `${TREASURE[st.id].n}`, TREASURE[st.id].img, 2]);
      const up = st.ch === 3 ? ['kin', 1] : st.ch === 2 ? ['ai', 2] : ['shu', 2];
      S.pig[up[0]] += up[1]; lines.push(['色', `${PIG[up[0]].n} ×${up[1]}`, 'icon-' + up[0], 1]);
      const sets1 = TSETS.filter(x => x.need.every(i => S.ura[i]));
      if (sets1.length > sets0) lines.push(['お宝がそろった', sets1[sets1.length - 1].n, TREASURE[st.id].img, 2]);
    } else if (G.ura && G.ura.spawned) lines.push(['裏の滲み', '取り逃がした…', 'p-' + URA[st.id].base]);
    // 図鑑: new 滲み met this battle
    for (const k of Object.keys(G.stats.seen || {})) if (FOES.includes(k) && Meta.foeAdd(k)) lines.push(['図鑑に載った', `${DEFS[k].name}`, 'p-' + k, 1]);
    if (win && !this.wasCleared && st.kin !== undefined) { S.haya += HAYA_FIRST; lines.push(['初クリア', `早筆札 ${HAYA_FIRST}`, 'icon-hayafude', 1]); }
    // 絵師ランク
    const xp = Math.round(st.ki * (win ? 10 : 5)), ups = Meta.addXp(xp);
    lines.push(['絵師の経験', `+${xp}`, 'icon-rank']);
    if (ups.length) lines.push(['絵師ランク', `${S.rank.lv} に上がった`, 'icon-rank', 2]);
    for (const c of Meta.kiseCheck()) lines.push(['着せ替え', `${c.n}`, c.id, 2]);
    for (const [p, n] of Meta.pigOverflow()) lines.push(['あまった色', `絵銭 ${n * PIG_ZENI[p]}`, 'icon-' + p]);
    Meta.save();
    this.win = win;
    this.lastResult = { win, stage: st, lines, next, pct, prevBest, record, advice: win ? null : advise(st) };
    this.go('result');
  },
};
window.App = App;

// ---------- 絵巻くじ: draw → sealed-scroll reveal → 受け取り箱 (keep or turn into 絵銭) ----------
const POOL_ZENI = { R: 120, SR: 450, UR: 1600 };
function pullGacha(b, n, first) {
  const S = Meta.S, cost = first ? G_FIRST : n === 1 ? G_COST : G_COST10;
  if (!Meta.spendKin(cost)) return null;
  if (first) S.gfirst = true;
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.random() * 100, guard = n >= 10 && i === 9;   // 10th draw: 名筆以上 確定
    const rar = guard ? (r < RATES.UR / (RATES.UR + RATES.SR) * 100 ? 'UR' : 'SR') : r < RATES.UR ? 'UR' : r < RATES.UR + RATES.SR ? 'SR' : 'R';
    const pool = poolOf(b, rar), k = pool[Math.floor(Math.random() * pool.length)];
    // the seal shows a rarity before opening; sometimes it shows one step lower and changes on opening (昇格演出)
    const fake = rar === 'UR' && Math.random() < .35 ? 'SR' : rar === 'SR' && Math.random() < .2 ? 'R' : rar;
    const item = { id: Date.now().toString(36) + i, k, rar, seal: fake, isNew: !S.owned[k] && !out.some(o => o.k === k) };
    out.push(item);
    S.pool.push({ id: item.id, k, at: Date.now() });
  }
  Meta.save();
  return out;
}
// keep one pooled draw: new → joins; already owned → +1 Lv (一形 Lv10 still evolves)
function takePooled(id) {
  const S = Meta.S, i = S.pool.findIndex(p => p.id === id); if (i < 0) return null;
  const { k } = S.pool[i]; S.pool.splice(i, 1);
  if (!S.owned[k]) { S.owned[k] = true; S.zukan[k] = S.zukan[k] || 1; if (S.form.length < 10) S.form.push(k); return { k, msg: '仲間になった' }; }
  const u = S.units[k];
  if (u.lv < FORM_CAP[u.form]) { u.lv++; if (u.form === 1 && u.lv >= FORM_CAP[1]) { u.form = 2; u.lv = 1; return { k, msg: `二形「${FORM_NAME[k][0]}」に進化！` }; } return { k, msg: `Lv ${u.lv} に上がった` }; }
  S.zeni += POOL_ZENI[DEFS[k].rar]; return { k, msg: `Lv上限のため 絵銭 ${POOL_ZENI[DEFS[k].rar]} に` };
}
function sellPooled(id) {
  const S = Meta.S, i = S.pool.findIndex(p => p.id === id); if (i < 0) return 0;
  const z = POOL_ZENI[DEFS[S.pool[i].k].rar]; S.pool.splice(i, 1); S.zeni += z; return z;
}
function ratesHTML(b) {
  const rows = ['UR', 'SR', 'R'].map(r => { const p = poolOf(b, r); return `<tr class="th"><td>${RAR[r].n}</td><td></td><td>${RATES[r]}%</td></tr>` + p.map(k => `<tr><td></td><td>${DEFS[k].name}</td><td>${(RATES[r] / p.length).toFixed(3)}%</td></tr>`).join(''); }).join('');
  const g = ['UR', 'SR'].map(r => { const p = poolOf(b, r), tot = RATES[r] / (RATES.UR + RATES.SR) * 100; return `<tr class="th"><td>${RAR[r].n}</td><td></td><td>${tot.toFixed(3)}%</td></tr>` + p.map(k => `<tr><td></td><td>${DEFS[k].name}</td><td>${(tot / p.length).toFixed(3)}%</td></tr>`).join(''); }).join('');
  return `<h3>${b.name}　提供割合</h3><p class="dsm">1回ごとの出現確率です。すべての中身を載せています。</p><table class="rates">${rows}</table>
    <h4>10連・11連の10回目（名筆以上 確定）</h4><table class="rates">${g}</table>
    <p class="dsm">引いた兵はいったん受け取り箱に入ります。受け取ると仲間に加わり、すでにいる兵ならLvが1上がります。絵銭に換えることもできます。</p>`;
}

// one unit's upgrade panel (re-rendered alone after a level-up)
function unitPanel(k) {
  const S = Meta.S, d = BDEF[k] || DEFS[k], u = Meta.unit(k), L = Meta.lv(k), m = 1 + (L - 1) * .08, cap = Meta.lvCap(k), cost = Meta.lvCost(k), pig = evoPig(k), need = Meta.evo3Need();
  const forms = [1, 2, 3].map(f => f <= u.form ? `<span class="fchip ${f === u.form ? 'on' : ''}"><img src="${Meta.art(k, 'p', f)}"><i>${FORM_LABEL[f]}</i></span>` : f === u.form + 1 ? `<span class="fchip q"><b>？</b><i>${FORM_LABEL[f]}</i></span>` : '').join('');
  const road = (ROAD[k] || []).map(([lbl], i) => u.form >= ROAD_FORM[i] ? `<span class="rd on"><i>${FORM_LABEL[ROAD_FORM[i]]}</i>${esc(lbl)}</span>` : `<span class="rd"><i>${FORM_LABEL[ROAD_FORM[i]]}</i>？？？</span>`).join('');
  let next;
  if (u.form === 1) next = `<div class="up-next">Lv${FORM_CAP[1]}になると……何かが起こる</div>`;
  else if (u.form === 2) next = `<div class="up-next">二形 Lv${FORM_CAP[2]} と <i style="background:${PIG[pig].c}"></i>${PIG[pig].n}×${need}（所持 ${S.pig[pig]}）で、さらに姿が変わる
    <button class="red sm" data-evo3="${k}" ${u.lv >= FORM_CAP[2] && S.pig[pig] >= need ? '' : 'disabled'}>三形に描き直す</button></div>`;
  else next = '<div class="up-next done">三形　―　最後の姿</div>';
  return `<div class="up-art ${u.form === 2 ? 'evo' : ''} ${u.form === 3 ? 'gold' : ''}"><img src="${Meta.art(k, 'f')}"></div>
    <div class="up-name"><b>${esc(Meta.name(k))}</b>${d.rar ? rarTag(k) : `<span class="star">${'★'.repeat(d.star)}</span>`}</div>
    <div class="up-forms">${forms}</div>
    <div class="abil">${esc(DEFS[k].abil || '')}</div>
    <div class="up-stats"><span>Lv<b>${u.lv}<small>/${cap}</small></b></span><span>体力<b>${Math.round(d.hp * m)}</b></span><span>攻撃<b>${Math.round(d.atk * m)}</b></span><span>射程<b>${d.range}</b></span><span>墨<b>${d.cost}</b></span></div>
    <div class="up-road">${road}</div>
    <button class="go" data-lv="${k}" ${u.lv >= cap || S.zeni < cost ? 'disabled' : ''}>${u.lv >= cap ? (u.form === 3 ? 'Lv 最大' : 'Lv上限') : `筆を重ねる　<img src="assets/img/icon-coin.webp">${cost}`}</button>
    ${next}`;
}

// ---------- ふりがな: readings on hard or unusual kanji (first time per text block) ----------
const RUBY = Object.entries({
  早筆札: 'はやふでふだ', 百姓: 'ひゃくしょう', 鍬: 'くわ', 猟師: 'りょうし', 戸板: 'といた', 箒: 'ほうき', 米俵: 'こめだわら', 婆: 'ばば', 蝦蟇: 'がま', 分福: 'ぶんぶく', 端渓: 'たんけい', 横綱: 'よこづな', 金鯱: 'きんしゃち', 鳳凰: 'ほうおう', 雷鼓: 'らいこ', 雷獣: 'らいじゅう', 六花: 'りっか', 千羽鶴: 'せんばづる', 墨染: 'すみぞめ', 剣豪: 'けんごう', 大僧正: 'だいそうじょう', 白面: 'はくめん', 大江: 'おおえ', 筆足軽: 'ふであしがる', 屏風衛: 'びょうぶえい', 大筆僧: 'おおふでそう', 長柄描き: 'ながえかき', 猫又: 'ねこまた', 墨力士: 'すみりきし', 提灯: 'ちょうちん',
  蛙: 'かえる', 絵馬: 'えま', 巫女: 'みこ', 扇舞: 'おうぎまい', 鷹匠: 'たかじょう', 鬼瓦: 'おにがわら', 墨龍丸: 'ぼくりゅうまる', 朱雀: 'すざく', 風神: 'ふうじん', 雷神: 'らいじん',
  狸: 'たぬき', 烏天狗: 'からすてんぐ', 鎧武者: 'よろいむしゃ', 九尾: 'きゅうび', 酒呑: 'しゅてん', 桜姫: 'さくらひめ', 雪舞: 'ゆきまい', 硯盾: 'すずりたて',
  滲み: 'にじみ', 硯楼: 'けんろう', 墨斎: 'ぼくさい', 白描: 'はくびょう', 絵銭: 'えせん', 金箔: 'きんぱく', 落款: 'らっかん', 屏風: 'びょうぶ', 筆技: 'ふでわざ',
  絵巻: 'えまき', 外伝: 'がいでん', 番外: 'ばんがい', 掟: 'おきて', 踏破: 'とうは', 気力: 'きりょく', 鴉: 'からす', 坊主: 'ぼうず', 牛車: 'ぎっしゃ', 不動: 'ふどう',
  白式: 'しろしき', 白鬼: 'しろおに', 帖: 'じょう', 頁: 'ぺーじ', 硯: 'すずり', 墨: 'すみ', 一形: 'いっけい', 二形: 'にけい', 三形: 'さんけい', 裏: 'うら', 宝: 'たから',
  神筆: 'しんぴつ', 名筆: 'めいひつ', 良筆: 'りょうひつ', 連携: 'れんけい', 渦筆: 'うずふで', 一閃: 'いっせん', 一文字: 'いちもんじ', 図鑑: 'ずかん', 編成: 'へんせい',
}).sort((a, b) => b[0].length - a[0].length);
const RUBY_RE = new RegExp(RUBY.map(([w]) => w).join('|'), 'g'), RUBY_T = new RegExp(RUBY_RE.source), RUBY_MAP = Object.fromEntries(RUBY);
function addRuby(el) {
  if (!el || App.lang !== 'ja') return;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('ruby, script, style, textarea, .noruby, canvas, h1') ? 2 : RUBY_T.test(n.nodeValue) ? 1 : 2 });
  const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const seen = new Set(), html = esc(n.nodeValue).replace(RUBY_RE, w => { if (seen.has(w)) return w; seen.add(w); return `<ruby>${w}<rt>${RUBY_MAP[w]}</rt></ruby>`; });
    const span = document.createElement('span'); span.innerHTML = html; n.replaceWith(...span.childNodes);
  }
}

// stage sheet on the 絵巻 screen (re-rendered alone when you pick a page — the map never reloads)
function sheetHTML(sel) {
  const S = Meta.S, ki = Meta.ki();
  const foes = [...new Set(sel.mix.concat([sel.heavy]))];
  const known = k => S.foes[k];
  const enemies = foes.map(k => `<li title="${known(k) ? DEFS[k].name : '？？？'}"><img src="assets/img/p-${k}.webp" class="${known(k) ? '' : 'unk'}"><span>${known(k) ? DEFS[k].name : '？？？'}</span></li>`).join('');
  const best = S.best[sel.id], tries = S.tries[sel.id] || 0;
  const rec = S.cleared[sel.id] ? '<span class="rec done">踏破済み</span>' : tries ? `<span class="rec">挑戦 ${tries}回 ・ 最高 ${Math.round((best || 0) * 100)}%</span>` : `<span class="rec">初めて勝つと <img src="assets/img/icon-kinpaku.webp">${sel.kin}</span>`;
  const t = TREASURE[sel.id];
  const ura = !t ? '' : S.ura[sel.id] ? `<div class="ura done"><img src="assets/img/${t.img}.webp">お宝「${esc(t.n)}」入手済み</div>` : S.cleared[sel.id] ? `<div class="ura"><img src="assets/img/${t.img}.webp" class="unk">ごくまれに<b>裏の滲み</b>が現れる頁</div>` : '';
  const rule = sel.rule ? `<div class="rule"><b>${RULES[sel.rule].n}</b>${RULES[sel.rule].d}</div>` : '';
  const haya = featOpen('haya') ? `<label class="haya ${S.haya ? '' : 'none'}"><input type="checkbox" data-haya ${S.useHaya && S.haya ? 'checked' : ''} ${S.haya ? '' : 'disabled'}><img src="assets/img/icon-hayafude.webp"><span><b>早筆札</b>で倍速<small>のこり ${S.haya}枚</small></span><button class="sub sm" data-buyhaya>買う</button></label>` : '';
  return `<div class="sh-head"><div><div class="sp-ch">${esc(sel.gaiden ? '外伝' : sel.chName)}</div><h2>${esc(sel.name)}</h2></div>${rec}</div>
    ${rule}<div class="sh-row"><ul class="enemies">${enemies}</ul>${ura}</div>
    <div class="sh-foot">${haya}<button class="sub" data-go="form">編成</button><button class="go big" data-sortie="${sel.id}" ${ki < sel.ki ? 'disabled' : ''}>出陣<small><img src="assets/img/icon-kiryoku.webp">${sel.ki}</small></button></div>
    ${ki < sel.ki ? `<div class="kilow">気力が足りない（あと ${fmtSec(Meta.kiNext())} で 1 回復）<button class="red sm" data-refill>金箔 ${KI_REFILL} で全回復</button></div>` : ''}`;
}
const NAV = [['form', '編成'], ['units', '強化'], ['chapters', '出陣'], ['gacha', '絵巻くじ'], ['zukan', '図鑑'], ['base', '硯楼'], ['kise', '着せ替え']];
const NAV_IMG = { form: 'nav-form', units: 'nav-units', chapters: 'nav-sortie', gacha: 'nav-gacha', zukan: 'nav-zukan', base: 'nav-base', kise: 'nav-kise' };
function homeNav() {
  const S = Meta.S, nextSt = STAGES.find(s => !s.gaiden && !s.extra && !S.cleared[s.id] && (!s.need || S.cleared[s.need]));
  let veiled = false;
  return NAV.map(([k, n]) => {
    if (k === 'chapters') return `<button class="big" data-go="chapters"><img src="assets/img/nav-sortie.webp"><b>出陣</b><small>${nextSt ? esc(nextSt.name) : '絵巻をえらぶ'}</small></button>`;
    if (featOpen(k)) return `<button data-go="${k}"><img src="assets/img/${NAV_IMG[k]}.webp"><b>${n}</b>${k === 'gacha' && !S.gfirst ? '<em class="badge">半額</em>' : k === 'gacha' && S.pool.length ? `<em class="badge">${S.pool.length}</em>` : k === 'zukan' && zukanUnclaimed() ? `<em class="badge">${zukanUnclaimed()}</em>` : ''}</button>`;
    if (veiled) return '';
    veiled = true; return `<button class="veil" disabled><span class="q">？</span><b>？？？</b><small>${esc(STAGES.find(s => s.id === FEAT[k]).name)}で開く</small></button>`;
  }).join('');
}
// features open up as you clear pages (くじ and 着せ替え early on purpose)
const FEAT = { form: '1-1', units: '1-2', gacha: '1-3', haya: '1-4', kise: '1-6', zukan: '1-8', base: '1-12' };
const k0 = k => k;
const zukanUnclaimed = () => { const S = Meta.S; return ROSTER.filter(k => S.zukan[k] && !S.zclaim[k]).length + FOES.filter(k => S.foes[k] && !S.zclaim['f:' + k]).length; };
const featOpen = f => !FEAT[f] || !!Meta.S.cleared[FEAT[f]];

// ---------- loss analysis: one concrete, actionable hint ----------
function advise(st) {
  const g = G.stats, S = Meta.S, form = S.form;
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  const name = k => DEFS[k].name;
  const leak = top(g.leak), killer = top(g.killedBy);
  const foe = (leak && leak[1] > 150 ? leak[0] : killer && killer[0]) || null;
  const tips = [];
  if (g.wasted > 20) tips.push([3, `墨が満杯のまま ${Math.round(g.wasted)}秒 あふれていた。左下の「墨をする」で上限を上げるか、安い紙の子をこまめに出して前線を厚くしよう。`]);
  if (G.grind === 1 && G.t > 50) tips.push([2.5, '「墨をする」を一度も使わなかった。序盤に1〜2回上げると、後半に出せる兵がずっと増える。']);
  if (foe) {
    const tr = DEFS[foe].traits || [];
    for (const t of tr) {
      const c = counters(t).filter(k => Meta.unlocked(k));
      const used = c.filter(k => g.deployed[k]);
      if (c.length && !used.length) tips.push([4, `${name(foe)}（${t}）に押し込まれた。${c.map(name).join('・')}は${t}に強い。${c.some(k => form.includes(k)) ? '戦場でもっと出してみよう。' : '編成に入れてみよう。'}`]);
    }
    if (foe === 'oni') tips.push([3.2, '大滲みが来ると前線が崩れる。来る前に壁（紙の子・鍋蓋の婆）を厚くし、大筆で足を止めよう。連携「鬼瓦と鍋蓋」なら衝撃で吹き飛ばない。']);
    if (foe === 'inu' && !g.deployed.kami) tips.push([2.8, '素早い滲み犬が抜けてきた。安い紙の子を切らさず出して足止めしよう。']);
  }
  if (!g.cannon && G.t > 40) tips.push([3.5, '大筆（右下）を一度も使わなかった。たまったら滲みが固まった所へ。押し返す力がある。']);
  const cheap = ROSTER.filter(k => Meta.unlocked(k) && Meta.unit(k).lv < Meta.lvCap(k) && Meta.lvCost(k) <= S.zeni);
  if (cheap.length) tips.push([1.8, `絵銭で${name(cheap[0])}などを強化できる。少しずつでも地力が上がる。`]);
  if (!activeCombos().length) { const c = COMBOS.find(c => c.u.every(k => Meta.unlocked(k))); if (c) tips.push([2.2, `編成で連携が1つも発動していない。${c.u.map(name).join('と')}を一緒に入れると「${c.n}」（${c.d}）。`]); }
  tips.sort((a, b) => b[0] - a[0]);
  return tips.length ? tips[0][1] : '負けた分だけ筆は太くなる。強化と心得を見直して、もう一度。';
}

// ---------- ink wipe transition ----------
function wipe(mid, done) {
  const w = wipeC.width = innerWidth, h = wipeC.height = innerHeight;
  let t0 = performance.now(), flipped = false;
  const seed = Math.random() * 10;
  const draw = now => {
    const t = (now - t0) / 360;
    wctx.clearRect(0, 0, w, h);
    let a, b;
    if (t < 1) { a = -0.2; b = easeInOut(t) * 1.25; }
    else { if (!flipped) { flipped = true; mid(); } a = easeInOut(Math.min(1, t - 1)) * 1.25 - .05; b = 1.3; }
    wctx.fillStyle = '#14110e';
    wctx.beginPath();
    const edge = (fx, dir) => { for (let y = -24; y <= h + 48; y += 24) { const j = Math.sin(y * .02 + seed) * 30 + Math.sin(y * .07 + seed * 2) * 12; wctx.lineTo(fx * w + j * dir, y); } };
    wctx.moveTo(a * w, -24); edge(b, 1); for (let y = h + 48; y >= -24; y -= 24) { const j = Math.sin(y * .02 + seed + 1) * 30; wctx.lineTo(a * w + j, y); }
    wctx.fill();
    if (t < 2.05) requestAnimationFrame(draw); else { wctx.clearRect(0, 0, w, h); done(); }
  };
  requestAnimationFrame(draw);
}

// battle: retreat button
const backBtn = document.createElement('button');
backBtn.className = 'b'; backBtn.textContent = '退く';
backBtn.onclick = () => { if (G && G.started && !G.over) { G.over = 'lose'; Meta.onBattleEnd(false); } }; // retreating still brings home the loss rewards
document.getElementById('top').prepend(backBtn);

// ---------- styles ----------
const css = document.createElement('style');
css.textContent = `
:root { --gold: #e8c46a; --gold2: #b8902c; --lac: #17120f; --paper: #f3e9d2; }
#screens, .scr { position: absolute; inset: 0; }
.scr { display: flex; flex-direction: column; color: ${INK}; animation: fadein .35s;
  font-family: "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", sans-serif; font-weight: 500; }
.scr h1, .scr h2, .home-nav b, .logo, .st-text, .st-title, .brand b, .tcol h3 { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif; }
@keyframes fadein { from { opacity: 0; } }
button { font-family: inherit; }
img { -webkit-user-drag: none; user-select: none; }
.seal { display: inline-flex; align-items: center; justify-content: center; text-align: center; border: 3px solid ${SHU}; color: ${SHU};
  border-radius: 4px; background: #f6ecd4ee; transform: rotate(-6deg); width: 66px; height: 66px; font-size: 14px; line-height: 1.15; font-weight: 700; box-shadow: 0 3px 10px #0006; }
/* panels: plain warm paper with a gold + lacquer rim — quiet behind text so it reads */
.panel, .stage-panel, .udetail, .st-box, .res-card, .up, .ul, .tcard {
  border: 0; border-radius: 10px; color: #1f1812; background: linear-gradient(#fbf5e6, #efe2c4);
  box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #1b1410, 0 14px 30px #000b; }
.cur { display: flex; gap: 8px; flex-wrap: wrap; }
.cur span { display: flex; align-items: center; gap: 4px; padding: 3px 14px 3px 4px; border-radius: 30px; font-size: 16px; font-weight: 800; color: #fff4dc;
  background: linear-gradient(#2a211bdd, #120e0cdd); box-shadow: inset 0 0 0 1.5px var(--gold2), 0 3px 8px #0006; }
.cur img { width: 30px; height: 30px; object-fit: contain; filter: drop-shadow(0 2px 2px #0008); }
.hdr { display: flex; align-items: center; gap: 14px; padding: 12px 18px; background: linear-gradient(#0d0a08e6, #0d0a0800); color: #fff4dc; position: relative; z-index: 2; }
.hdr h1 { margin: 0; font-size: 24px; letter-spacing: .2em; flex: 1; text-shadow: 0 2px 0 #000, 0 0 12px #000; }
.lac, .back, button.go, button.sub, button.red {
  border: 0; cursor: pointer; color: #fff7e6; letter-spacing: .1em; text-shadow: 0 1px 0 #000a; border-radius: 8px;
  background: linear-gradient(#45362b, #1c1510); box-shadow: inset 0 0 0 1.5px var(--gold), inset 0 0 0 3px #1c1510, 0 4px 10px #0009;
  padding: 12px 26px; font-size: 17px; font-weight: 800; transition: transform .08s, filter .15s; }
button.red, button.go.red { background: linear-gradient(#d9503f, #8e1f17); }
button.sub { font-size: 15px; padding: 10px 18px; background: linear-gradient(#5a4a3c, #2c231c); }
button.sm { font-size: 13px; padding: 7px 12px; letter-spacing: .04em; }
.back { font-size: 14px; padding: 9px 20px; }
.lac:hover, .back:hover, button.go:hover, button.red:hover, button.sub:hover { filter: brightness(1.18); }
button:active { transform: translateY(2px); }
button:disabled { filter: grayscale(.8) brightness(.6) !important; cursor: default; }
.hint { font-size: 14px; font-weight: 700; color: #fff4dc; text-shadow: 0 1px 2px #000, 0 0 6px #000, 0 0 12px #000; }
/* title */
.scr-title { cursor: pointer; }
.title-wrap { flex: 1; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; padding: 7vh 8vw 6vh; }
.logo { position: relative; display: flex; flex-direction: column; align-items: center; color: #fff4dc; }
.logo h1 { margin: 0; display: flex; gap: .05em; font-size: clamp(56px, 10vw, 132px); font-weight: 900; letter-spacing: 0; line-height: 1;
  text-shadow: 0 0 2px #000, 3px 4px 0 #1b1410, 0 0 30px #000c; }
.logo h1 span:nth-child(odd) { transform: translateY(-.08em); }
.logo p { margin: 10px 0 0; letter-spacing: .5em; font-size: 15px; text-shadow: 0 2px 6px #000; }
.logo .seal { position: absolute; right: -40px; bottom: -36px; }
.tap { align-self: center; background: linear-gradient(90deg, transparent, #0009, transparent); border: 0; color: #fff4dc; font-size: 20px; letter-spacing: .4em; padding: 10px 80px;
  animation: blink 1.8s infinite; cursor: pointer; text-shadow: 0 2px 4px #000; }
@keyframes blink { 50% { opacity: .35; } }
/* home */
.home-hdr { justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 12px; font-size: 22px; letter-spacing: .2em; text-shadow: 0 2px 0 #000, 0 0 12px #000; }
.brand .seal { width: 46px; height: 46px; font-size: 11px; }
.home-nav { position: absolute; right: 3.5vw; top: 54%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px; width: min(360px, 80vw); }
.home-nav button { position: relative; display: grid; grid-template-columns: 64px 1fr; grid-template-rows: auto auto; align-items: center; column-gap: 12px; text-align: left;
  border: 0; border-radius: 12px; cursor: pointer; color: #fff7e6; padding: 10px 22px 10px 12px;
  background: linear-gradient(100deg, #2c221bf2, #17110df2); box-shadow: inset 0 0 0 1.5px var(--gold), inset 0 0 0 4px #17110d, 0 8px 18px #000a;
  transition: transform .12s, filter .15s; }
.home-nav button:hover { transform: translateX(-6px); filter: drop-shadow(0 5px 6px #0008) brightness(1.15); }
.home-nav img { grid-row: 1 / span 2; width: 64px; height: 64px; object-fit: contain; filter: drop-shadow(0 3px 3px #000a); }
.home-nav b { font-size: 26px; letter-spacing: .25em; text-shadow: 0 2px 0 #000; } .home-nav small { color: #f3dfb4; font-size: 13px; font-weight: 700; }
.home-nav .badge { font-style: normal; margin-left: 8px; background: ${SHU}; color: #fff; border-radius: 10px; padding: 0 7px; }
.home-nav .big { background: linear-gradient(100deg, #c7402f, #7d1a13); padding: 16px 22px 16px 12px; }
.home-nav .big img { width: 78px; height: 78px; } .home-nav .big b { font-size: 34px; }
.home-nav .ghost { display: block; background: none; box-shadow: none; padding: 4px 18px; font-size: 13px; opacity: .9; text-shadow: 0 2px 4px #000; }
/* map */
.scr-map { background: #1b1410; }
.map-area { position: absolute; inset: 0; overflow: hidden; }
.map-box { position: absolute; left: 50%; top: 50%; width: max(100vw, 150vh); aspect-ratio: 3 / 2; transform: translate(-50%, -50%);
  background: url(assets/img/bg-map.webp) center / 100% 100%; }
.node { position: absolute; transform: translate(-50%, -50%); border: 0; background: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.node .dot { width: 46px; height: 46px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; color: #fff4dc;
  background: radial-gradient(circle at 35% 30%, #3a2e26, #120d0a); box-shadow: 0 0 0 3px var(--gold), 0 0 0 6px #120d0a, 0 6px 12px #000a; text-shadow: 0 1px 0 #000; }
.node.done .dot { background: radial-gradient(circle at 35% 30%, #e0503e, #8e1f17); }
.node.gai .dot { box-shadow: 0 0 0 3px #e0503e, 0 0 0 6px #120d0a, 0 6px 12px #000a; }
.node.on .dot { animation: ping 1.3s infinite; }
@keyframes ping { 50% { box-shadow: 0 0 0 3px var(--gold), 0 0 0 6px #120d0a, 0 0 0 16px #e8c46a55, 0 6px 12px #000a; } }
.node.lock { opacity: .55; cursor: default; filter: grayscale(.7); }
.node .lbl { background: linear-gradient(#2a211bf5, #120e0cf5); color: #fff7e6; padding: 5px 14px; border-radius: 4px; font-size: 15px; font-weight: 800; white-space: nowrap;
  box-shadow: inset 0 0 0 1px var(--gold2), 0 3px 6px #0008; letter-spacing: .08em; }
.stage-panel { position: absolute; right: 18px; top: 80px; bottom: 18px; width: min(390px, 46vw); padding: 16px 18px 14px; display: flex; flex-direction: column; gap: 6px; overflow-y: auto; z-index: 2;
  filter: drop-shadow(0 10px 20px #000a); }
.stage-panel h2 { margin: 0; font-size: 26px; letter-spacing: .12em; }
.sp-ch { font-size: 13px; color: #6b5844; font-weight: 700; letter-spacing: .2em; }
.sp-row { font-size: 15px; }
.sp-sub { font-size: 13px; font-weight: 800; margin-top: 8px; padding-bottom: 3px; border-bottom: 2px solid #b8902c66; letter-spacing: .12em; color: #5a4634; }
.rec { font-size: 14px; font-weight: 700; background: #1f18120d; border-radius: 6px; padding: 6px 10px; position: relative; }
.rec b { color: ${SHU}; font-size: 17px; } .rec.done { color: ${SHU}; }
.rec i { display: block; height: 6px; margin-top: 5px; border-radius: 3px; background: linear-gradient(90deg, ${SHU} var(--w), #1f181222 var(--w)); }
.tips { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.tips li { display: flex; align-items: center; gap: 6px; font-size: 13px; }
.tips em { font-style: normal; font-weight: 900; color: #fff; background: ${SHU}; border-radius: 4px; padding: 1px 8px; margin-right: 4px; }
.tips img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2px #2a211b; background: #e4d6b8; }
.mini-teach { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; } .mini-teach small { font-size: 13px; color: #6b5844; }
.mini-teach .sub { margin-left: auto; }
.tseal { font-size: 13px; font-weight: 900; color: #fff; padding: 3px 9px; border-radius: 4px; background: #3b2f26; }
.br-墨 .tk, .tseal.br-墨 { background: #2b2b33; } .br-兵 .tk, .tseal.br-兵 { background: #2f5d8a; } .br-楼 .tk, .tseal.br-楼 { background: ${SHU}; }
.enemies { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.enemies li { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 800; }
.enemies img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; background: #2a211b; box-shadow: 0 0 0 2px #2a211b; }
.enemies em { display: block; font-style: normal; color: ${SHU}; font-size: 12px; }
.drop { font-size: 13px; color: ${SHU}; margin-top: 6px; font-weight: 800; }
.mini-form { display: flex; flex-wrap: wrap; gap: 4px; }
.mini-form img { width: 48px; height: 48px; border-radius: 4px; object-fit: cover; box-shadow: 0 0 0 2px #2a211b; background: #e4d6b8; }
.sp-btns { margin-top: auto; display: flex; gap: 8px; align-items: center; } .sp-btns .go { flex: 1; font-size: 24px; background: linear-gradient(#d9503f, #8e1f17); padding: 14px; }
/* formation */
.form-wrap { flex: 1; overflow-y: auto; padding: 0 22px 22px; color: #fff4dc; }
.slots { display: grid; grid-template-columns: repeat(5, 96px); gap: 8px; justify-content: center; padding: 14px; border-radius: 6px; width: max-content; margin: 0 auto;
  background: linear-gradient(#120d0acc, #2a211bcc); box-shadow: inset 0 0 0 1.5px var(--gold2), 0 8px 20px #0008; }
.slot { position: relative; width: 96px; height: 96px; border: 0; padding: 0; border-radius: 6px; cursor: pointer; overflow: hidden; background: #e4d6b8;
  box-shadow: inset 0 0 0 2px var(--gold); }
.slot img { width: 100%; height: 100%; object-fit: cover; }
.slot.empty { background: #ffffff0d; box-shadow: inset 0 0 0 2px #e8c46a44; cursor: default; }
.slot span { position: absolute; right: 4px; bottom: 3px; font-size: 13px; font-weight: 900; color: #fff4dc; text-shadow: 0 1px 2px #000, 0 0 4px #000; }
.form-wrap .hint { text-align: center; text-shadow: 0 2px 4px #000; }
.roster { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.ro { position: relative; color: #fff4dc; cursor: pointer; text-align: left; display: flex; flex-direction: column; padding: 8px 10px 10px; border: 0; border-radius: 8px;
  background: radial-gradient(ellipse at 50% 35%, #f3e9d2 0 45%, #d9c49a 75%, #b89c6a) top / 100% 160px no-repeat, linear-gradient(#2a211b, #120d0a);
  box-shadow: inset 0 0 0 2px #e8c46a, 0 6px 12px #000a; transition: transform .1s; }
.ro .ro-n { text-shadow: 0 2px 0 #000; margin-top: 4px; } .ro small { color: #f6e6c4; }
.ro:hover { transform: translateY(-3px); }
.ro-art { width: 100%; height: 150px; object-fit: contain; filter: drop-shadow(0 4px 4px #0006); }
.ro.in { filter: drop-shadow(0 0 10px #e0503e) drop-shadow(0 6px 8px #0009); }
.ro.lock { min-height: 190px; justify-content: center; text-align: center; cursor: default; background: linear-gradient(#2a211b, #120d0a); color: #f0dcb088; }
.ro-n { font-weight: 900; font-size: 17px; } .ro small { font-size: 13px; font-weight: 700; line-height: 1.45; }
.stamp { position: absolute; top: 6px; right: 6px; border: 3px double ${SHU}; color: ${SHU}; font-weight: 900; padding: 0 6px; transform: rotate(10deg); background: #f6ecd4cc; }
/* units */
.units-wrap { flex: 1; display: flex; gap: 16px; padding: 0 20px 20px; min-height: 0; }
.ulist { width: 240px; display: flex; flex-direction: column; gap: 4px; overflow-y: auto; }
.ul { display: flex; align-items: center; gap: 10px; padding: 6px 10px; cursor: pointer; text-align: left; margin: 3px 5px; }
.ul img { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2px #2a211b; }
.ul span { display: flex; flex-direction: column; font-weight: 900; font-size: 15px; } .ul small { font-weight: 700; font-size: 12px; color: #6b5844; }
.ul.on { box-shadow: 0 0 0 3px ${SHU}, 0 0 0 6px #1b1410, 0 0 18px #e8c46a; } .ul.lock { opacity: .55; justify-content: center; }
.udetail { flex: 1; display: flex; gap: 18px; align-items: center; padding: 18px 24px; flex-wrap: wrap; margin: 4px 6px; }
.udetail.flash { animation: evo 1.2s; } @keyframes evo { 30% { filter: drop-shadow(0 0 40px ${SHU}) brightness(1.4); } }
.ud-art { width: min(360px, 38vw); max-height: 60vh; object-fit: contain; filter: drop-shadow(0 8px 8px #0006); }
.ud-art.evo { filter: drop-shadow(0 0 14px ${SHU}) drop-shadow(0 8px 8px #0006); }
.ud-info { flex: 1; min-width: 250px; display: flex; flex-direction: column; gap: 10px; }
.ud-info h2 { margin: 0; letter-spacing: .12em; font-size: 28px; } .star { color: var(--gold2); font-size: 18px; text-shadow: 0 1px 0 #000; }
.abil { color: #2f5d8a; font-weight: 900; }
.ud-info table { border-collapse: collapse; font-size: 17px; } .ud-info th { text-align: left; font-weight: 700; color: #6b5844; padding: 3px 22px 3px 0; } .ud-info td { font-weight: 900; }
.evo { font-size: 14px; font-weight: 700; display: flex; flex-direction: column; gap: 6px; border-top: 1px dashed #2a221c66; padding-top: 8px; }
.evo i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
.evo.done { color: ${SHU}; font-weight: 900; }
/* base */
.base-wrap { margin-left: auto; width: min(480px, 92vw); padding: 0 22px; display: flex; flex-direction: column; gap: 8px; color: #fff4dc; }
.up { padding: 12px 14px; margin: 4px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.up b { font-size: 19px; } .up small { font-weight: 700; color: #6b5844; } .up .ud { font-size: 14px; color: #4a3a2c; font-weight: 700; } .up .go { font-size: 14px; padding: 10px 16px; }
.base-wrap .hint { text-shadow: 0 2px 4px #000; }
/* story */
.scr-story { cursor: pointer; }
.story-wrap { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; padding: 4vh 5vw; gap: 10px; position: relative; }
.st-title { position: absolute; top: 4vh; left: 5vw; color: #fff4dc; padding: 8px 26px; letter-spacing: .3em; font-size: 22px; font-weight: 900;
  background: linear-gradient(90deg, #120d0af0, #120d0a00); text-shadow: 0 2px 0 #000; }
.st-koma { position: absolute; left: 3vw; bottom: 3vh; height: min(62vh, 520px); filter: drop-shadow(0 8px 12px #000a); pointer-events: none; }
.st-box { position: relative; margin-left: min(24vw, 300px); padding: 22px 28px 26px; min-height: 140px; }
.st-name { position: absolute; top: -20px; left: 18px; background: linear-gradient(#d9503f, #8e1f17); border-radius: 6px; box-shadow: 0 0 0 2px var(--gold), 0 4px 8px #0008; color: #fff4dc; padding: 5px 24px; font-weight: 900; letter-spacing: .3em; }
.st-text { margin: 0; white-space: pre-line; line-height: 1.9; font-size: 21px; font-weight: 600; }
.st-next { position: absolute; right: 8px; bottom: 0; animation: blink 1s infinite; color: ${SHU}; }
.skip { position: absolute; top: 4vh; right: 4vw; border: 0; cursor: pointer; color: #fff4dc; border-radius: 8px; background: #1c1510e6; box-shadow: inset 0 0 0 1.5px var(--gold); padding: 8px 22px; letter-spacing: .2em; font-weight: 800; }
/* result */
.res-wrap { margin: auto; text-align: center; padding: 24px 40px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.res-wrap h1 { font-size: clamp(44px, 7vw, 84px); letter-spacing: .2em; margin: 0; color: #fff4dc; font-weight: 900; text-shadow: 3px 4px 0 #1b1410, 0 0 30px #000c; }
.res-wrap.win h1 { color: #ffe9b0; }
.res-st { letter-spacing: .3em; font-weight: 900; color: #fff4dc; text-shadow: 0 2px 4px #000; }
.res-card { padding: 16px 22px; min-width: min(460px, 90vw); text-align: left; display: flex; flex-direction: column; gap: 10px; }
.res-list { list-style: none; margin: 0; padding: 0; font-size: 17px; font-weight: 700; }
.res-list li { display: flex; justify-content: space-between; gap: 20px; padding: 5px 2px; border-bottom: 1px dashed #b8902c66; } .res-list li b { font-size: 19px; }
.res-bar { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; font-weight: 800; position: relative; }
.res-bar b { font-size: 26px; color: ${SHU}; }
.res-bar .bar { position: relative; height: 14px; border-radius: 7px; background: #1f181222; overflow: hidden; }
.res-bar .bar i { position: absolute; inset: 0 auto 0 0; width: var(--w); background: linear-gradient(90deg, #8e1f17, #e0503e); border-radius: 7px; }
.res-bar .bar i.prev { background: #1f181244; }
.res-bar .new { position: absolute; right: 0; top: -22px; font-style: normal; color: #fff; background: ${SHU}; font-size: 12px; padding: 1px 8px; border-radius: 4px; }
.advice { display: flex; gap: 12px; align-items: flex-start; background: #fff9ec; border-radius: 8px; padding: 10px 12px; box-shadow: inset 0 0 0 1.5px #b8902c88; }
.advice img { width: 56px; height: 56px; object-fit: cover; object-position: top; border-radius: 50%; background: #e4d6b8; box-shadow: 0 0 0 2px #2a211b; flex: none; }
.advice p { margin: 0; font-size: 15px; line-height: 1.6; font-weight: 700; } .advice b { display: block; color: ${SHU}; font-size: 13px; }
.res-btns { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.res-btns .go { font-size: 20px; padding: 14px 36px; }
/* teachings */
.teach-wrap { flex: 1; overflow-y: auto; padding: 0 22px 22px; display: flex; flex-direction: column; gap: 10px; }
.tslots { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; align-items: stretch; background: linear-gradient(#120d0ae0, #2a211be0); padding: 10px; border-radius: 10px; box-shadow: inset 0 0 0 1.5px var(--gold2), 0 8px 20px #0008; }
.tlabel { grid-column: 1 / -1; color: #fff4dc; font-weight: 900; letter-spacing: .1em; font-size: 15px; }
.tslot { border: 0; border-radius: 8px; min-height: 74px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; gap: 3px; padding: 6px;
  color: #f3dfb4; background: #ffffff10; box-shadow: inset 0 0 0 2px #e8c46a55; font: inherit; }
.tslot small { font-size: 12px; font-weight: 700; } .tslot.lock { opacity: .5; }
.tslot.on { cursor: pointer; color: #fff; box-shadow: inset 0 0 0 2px var(--gold); } .tslot.on b { font-size: 17px; }
.tslot.on.br-墨 { background: #2b2b33; } .tslot.on.br-兵 { background: #2f5d8a; } .tslot.on.br-楼 { background: #9a2a22; }
.tcols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.tcol { display: flex; flex-direction: column; gap: 8px; } .tcol h3 { margin: 0; color: #fff4dc; font-size: 17px; letter-spacing: .12em; text-shadow: 0 2px 0 #000, 0 0 10px #000; }
.tcard { display: flex; align-items: center; gap: 10px; padding: 10px; margin: 3px; }
.tcard .tk { flex: none; width: 42px; height: 42px; border-radius: 50%; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; box-shadow: 0 0 0 2px var(--gold); }
.tcard .tb { flex: 1; display: flex; flex-direction: column; } .tcard b { font-size: 16px; } .tcard small { font-size: 13px; font-weight: 700; color: #4a3a2c; line-height: 1.4; }
.tcard:not(.have) { background: linear-gradient(#e9dfca, #d8c9a8); } .tcard:not(.have) .tk { filter: grayscale(.7); }
.tcard.on { box-shadow: 0 0 0 3px ${SHU}, 0 0 0 6px #1b1410, 0 10px 24px #000b; }
.tcard button img { width: 18px; height: 18px; vertical-align: -4px; }
@media (max-width: 760px) {
  .hdr { flex-wrap: wrap; gap: 8px; padding: 10px 12px; } .hdr h1 { font-size: 17px; letter-spacing: .08em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .cur { gap: 4px; width: 100%; } .cur span { font-size: 12px; padding: 2px 10px 2px 2px; } .cur img { width: 22px; height: 22px; }
  .brand { font-size: 17px; } .back { padding: 7px 14px; font-size: 13px; }
  .logo h1 { font-size: 15vw; } .logo .seal { right: -10px; bottom: -50px; }
  .stage-panel { left: 10px; right: 10px; width: auto; top: auto; height: 50vh; }
  .units-wrap { flex-direction: column; } .ulist { width: auto; flex-direction: row; overflow-x: auto; flex: none; }
  .slots { grid-template-columns: repeat(5, 1fr); width: auto; } .slot { width: auto; height: auto; aspect-ratio: 1; }
  .home-nav { right: 4vw; top: auto; bottom: 3vh; transform: none; }
  .st-box { margin-left: 0; } .st-koma { height: 40vh; bottom: 30vh; }
  .tcols { grid-template-columns: 1fr; } .res-wrap { padding: 16px 12px; } .res-wrap h1 { font-size: 9vw; letter-spacing: .04em; white-space: nowrap; }
}
/* ===== v3: centred layouts, gacha, zukan ===== */
.hdr { display: grid; grid-template-columns: auto 1fr auto; } .hdr h1 { text-align: center; }
.home-hdr { display: flex; }
.cur .ki { position: relative; } .cur .ki small { font-size: 12px; opacity: .8; } .cur .ki em { font-style: normal; font-size: 11px; color: #f3dfb4; margin-left: 2px; }
.cur .kin { box-shadow: inset 0 0 0 1.5px #ffd76a, 0 0 10px #ffd76a55, 0 3px 8px #0006; }
.rar { font-style: normal; font-size: 11px; font-weight: 900; color: #fff; padding: 1px 7px; border-radius: 4px; letter-spacing: .1em; box-shadow: 0 1px 2px #0006; }
.r-R.rar, .rar.r-R { background: #5f86a8; } .rar.r-SR { background: linear-gradient(#e0b444, #a8781a); } .rar.r-UR { background: linear-gradient(90deg, #e0503e, #e8a23a, #d0402a); box-shadow: 0 0 8px #ff8a4a; } .rar.r-B { background: #6b5844; }
/* home: everything on the centre line */
.home-nav { left: 50%; right: auto; top: auto; bottom: 3.5vh; transform: translateX(-50%); flex-direction: row; align-items: flex-end; gap: 10px; width: auto; }
.home-nav button { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 2px; width: 112px; height: 118px; padding: 8px 6px 10px; text-align: center; grid-template-columns: none; }
.home-nav button:hover { transform: translateY(-6px); }
.home-nav img { width: 64px; height: 64px; grid-row: auto; }
.home-nav b { font-size: 19px; letter-spacing: .12em; } .home-nav small { font-size: 11px; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.home-nav .big { width: 176px; height: 158px; padding: 10px 10px 12px; } .home-nav .big img { width: 82px; height: 82px; } .home-nav .big b { font-size: 30px; }
.home-nav .badge { position: absolute; top: -8px; right: -6px; margin: 0; font-size: 12px; padding: 1px 8px; animation: pulse 1.4s infinite; }
.home-title { position: absolute; right: 18px; bottom: 10px; background: none; border: 0; color: #fff4dccc; cursor: pointer; text-shadow: 0 2px 4px #000; font: inherit; font-size: 13px; }
.home-ban { position: absolute; left: 50%; top: 92px; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; padding: 6px 18px 6px 6px; border: 0; border-radius: 10px; cursor: pointer; color: #fff7e6; text-align: left;
  background: linear-gradient(90deg, #8e1f17f0, #2a1a12f0); box-shadow: inset 0 0 0 1.5px var(--gold), 0 6px 14px #000a; animation: fadein .5s; }
.home-ban img { width: 120px; height: 62px; object-fit: cover; border-radius: 6px; } .home-ban span { display: flex; flex-direction: column; font-weight: 900; font-size: 18px; letter-spacing: .08em; }
.home-ban em { font-style: normal; font-size: 11px; color: #ffd76a; } .home-ban small { font-size: 12px; color: #f3dfb4; }
/* map: map and panel side by side, centred */
.map-area { display: none; }
.scr-map { background: radial-gradient(ellipse at center, #3a2c22, #120d0a); }
.map-wrap { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 16px; width: min(1360px, 96vw); margin: 0 auto 16px; align-items: center; }
.map-wrap .map-box { position: relative; left: auto; top: auto; transform: none; width: 100%; max-height: 100%; aspect-ratio: 3 / 2; border-radius: 10px; box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #120d0a, 0 14px 30px #000b; }
.map-wrap .stage-panel { position: relative; right: auto; top: auto; bottom: auto; width: auto; max-height: 100%; }
.tico { width: 18px; height: 18px; vertical-align: -4px; }
.ura { font-size: 13px; font-weight: 700; color: #4a2a6a; background: #6a3a9a14; border-radius: 6px; padding: 6px 10px; display: flex; align-items: center; gap: 8px; }
.ura.done { color: #7a3a10; background: #e8c46a33; } .ura img { width: 30px; height: 30px; }
.cmb-on { color: #fff; background: #2f5d8a; border-radius: 4px; padding: 0 8px; font-size: 12px; }
.sp-btns .go small, .res-btns .go small { display: inline-flex; align-items: center; gap: 2px; font-size: 14px; margin-left: 8px; opacity: .95; }
.sp-btns .go small img, .res-btns .go small img { width: 20px; height: 20px; }
.kilow { font-size: 13px; font-weight: 700; color: #8e1f17; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
/* formation */
.form-wrap { width: min(1360px, 100vw); margin: 0 auto; }
.form-cols { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 14px; margin-top: 10px; align-items: start; }
.cmbs { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 10px; background: linear-gradient(#120d0ae6, #2a211be6); box-shadow: inset 0 0 0 1.5px var(--gold2), 0 8px 20px #0008; position: sticky; top: 0; }
.cmbs h3 { margin: 0 0 4px; font-size: 17px; letter-spacing: .1em; } .cmbs h3 small { font-size: 12px; color: #f3dfb4; letter-spacing: 0; }
.cmb { display: flex; gap: 8px; align-items: center; padding: 6px 8px; border-radius: 8px; background: #ffffff0a; opacity: .75; }
.cmb.far { opacity: .45; } .cmb.on { opacity: 1; background: linear-gradient(90deg, #2f5d8acc, #2f5d8a33); box-shadow: inset 0 0 0 1.5px #8fc0ff; }
.cmb-u { display: flex; } .cmb-u img { width: 34px; height: 34px; border-radius: 50%; margin-right: -8px; box-shadow: 0 0 0 2px #120d0a; background: #e4d6b8; object-fit: cover; opacity: .55; } .cmb-u img.in { opacity: 1; box-shadow: 0 0 0 2px #8fc0ff; }
.cmb > div:last-child { display: flex; flex-direction: column; margin-left: 10px; } .cmb b { font-size: 14px; } .cmb small { font-size: 12px; color: #f3dfb4; }
.ro .rar { position: absolute; top: 8px; left: 8px; z-index: 1; }
/* units */
.units-wrap { width: min(1200px, 100vw); margin: 0 auto; }
.ul { position: relative; } .ul .rar { position: absolute; right: 8px; top: 6px; }
.plus { color: #d0402a; font-weight: 900; }
.road { border-top: 1px dashed #2a221c66; padding-top: 8px; } .rd-h { font-weight: 900; font-size: 14px; } .rd-h small { font-weight: 700; color: #6b5844; font-size: 12px; }
.rd-row { display: flex; align-items: center; gap: 0; margin-top: 6px; }
.rd { display: flex; flex-direction: column; align-items: center; padding: 6px 10px; border-radius: 8px; background: #1f18120f; opacity: .55; min-width: 120px; text-align: center; }
.rd.on { opacity: 1; background: linear-gradient(#e0503e, #8e1f17); color: #fff; box-shadow: 0 0 0 2px var(--gold); }
.rd i { font-style: normal; font-size: 12px; font-weight: 900; } .rd b { font-size: 14px; }
.rd-line { flex: 0 0 24px; height: 3px; background: #b8902c; }
/* base */
.base-wrap { margin: 0 auto; }
/* gacha */
.gacha-wrap { flex: 1; min-height: 0; width: min(1240px, 96vw); margin: 0 auto 16px; display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 14px; }
.ban-list { display: flex; flex-direction: column; gap: 8px; }
.ban-tab { position: relative; display: flex; align-items: center; gap: 8px; padding: 6px; border: 0; border-radius: 8px; cursor: pointer; text-align: left; color: #fff7e6; font: inherit;
  background: linear-gradient(#2c221bf2, #17110df2); box-shadow: inset 0 0 0 1.5px #b8902c88, 0 6px 12px #0008; transition: transform .12s; }
.ban-tab:hover { transform: translateX(4px); } .ban-tab.on { box-shadow: inset 0 0 0 2px var(--gold), 0 0 16px #e8c46a66; background: linear-gradient(#5a2016f2, #1c100cf2); }
.ban-tab img { width: 92px; height: 52px; object-fit: cover; border-radius: 5px; } .ban-tab b { display: block; font-size: 15px; } .ban-tab small { font-size: 11px; color: #f3dfb4; }
.ban-tab em { position: absolute; top: -6px; right: -4px; font-style: normal; font-size: 11px; font-weight: 900; background: ${SHU}; color: #fff; padding: 1px 7px; border-radius: 4px; }
.ban-tab.kinbuy { margin-top: auto; } .ban-tab.kinbuy img { width: 52px; object-fit: contain; }
.ban-main { display: flex; flex-direction: column; gap: 10px; min-height: 0; }
.ban-art { position: relative; flex: 1; min-height: 240px; border-radius: 12px; background: center / cover; box-shadow: 0 0 0 2px var(--gold), 0 0 0 5px #120d0a, 0 14px 30px #000b; overflow: hidden; }
.ban-feat { position: absolute; inset: 0 0 52px 0; display: flex; justify-content: center; align-items: flex-end; gap: 4%; }
.bf { display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
.bf img { height: 84%; max-height: 380px; object-fit: contain; filter: drop-shadow(0 0 18px #ffd76acc) drop-shadow(0 8px 8px #000a); animation: float 3s ease-in-out infinite; }
.bf:nth-child(2) img { animation-delay: -1.5s; }
@keyframes float { 50% { transform: translateY(-8px); } }
.bf span { display: flex; align-items: center; gap: 6px; font-weight: 900; font-size: 18px; color: #fff; text-shadow: 0 2px 0 #000, 0 0 8px #000; } .bf em { font-style: normal; font-size: 11px; background: #2f5d8a; padding: 0 6px; border-radius: 4px; }
.ban-title { position: absolute; left: 0; right: 0; bottom: 0; padding: 8px 16px; display: flex; justify-content: space-between; align-items: baseline; background: linear-gradient(transparent, #000c); color: #fff4dc; }
.ban-title b { font-family: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif; font-size: 28px; letter-spacing: .2em; text-shadow: 0 2px 0 #000; } .ban-title small { font-weight: 800; color: #ffd76a; }
.ban-d { margin: 0; font-size: 14px; font-weight: 700; color: #fff4dc; text-align: center; text-shadow: 0 1px 2px #000, 0 0 6px #000; }
.ban-btns { display: flex; justify-content: center; gap: 16px; }
.ban-btns .go { display: flex; flex-direction: column; align-items: center; min-width: 240px; font-size: 22px; padding: 10px 24px 12px; } .ban-btns .go small { font-size: 12px; letter-spacing: .04em; color: #ffe9b0; }
.ban-btns img, .packs img { width: 24px; height: 24px; vertical-align: -5px; }
.ban-links { display: flex; justify-content: center; gap: 16px; } .ban-links button { background: none; border: 0; color: #ffe9b0; text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; text-shadow: 0 1px 2px #000; }
/* gacha result */
.gres-wrap { margin: auto; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 20px; }
.gres-wrap h1 { margin: 0; color: #fff4dc; font-size: clamp(32px, 5vw, 56px); letter-spacing: .2em; text-shadow: 3px 4px 0 #1b1410, 0 0 30px #000c; }
.gres-wrap.g-UR h1 { color: #ffd76a; text-shadow: 0 0 30px #ff7a3a, 3px 4px 0 #1b1410; animation: pop .6s; }
.gres { display: grid; grid-template-columns: repeat(6, 150px); gap: 10px; justify-content: center; } .gres:not(.many) { grid-template-columns: 240px; }
.gr { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 8px 6px; border-radius: 10px; text-align: center; color: #fff4dc; background: linear-gradient(#2c221bf2, #17110df2);
  box-shadow: inset 0 0 0 1.5px #5f86a8, 0 6px 12px #0008; animation: flip .5s backwards; }
.gr img { height: 120px; max-width: 100%; object-fit: contain; filter: drop-shadow(0 4px 4px #000a); } .gres:not(.many) .gr img { height: 260px; }
.gr b { font-size: 14px; } .gr small { font-size: 11px; color: #f3dfb4; }
.gr.r-SR { box-shadow: inset 0 0 0 2px #e0b444, 0 0 16px #e0b44488; background: linear-gradient(#4a3416f2, #1c140cf2); }
.gr.r-UR { box-shadow: inset 0 0 0 2px #ffd76a, 0 0 30px #ff7a3a; background: radial-gradient(circle at 50% 40%, #a8401af2, #2a0e08f2); }
@keyframes flip { from { transform: rotateY(90deg) scale(.8); opacity: 0; } }
@keyframes pop { from { transform: scale(.6); opacity: 0; } }
/* zukan */
.zukan-wrap { flex: 1; min-height: 0; overflow-y: auto; width: min(1200px, 96vw); margin: 0 auto 16px; display: flex; flex-direction: column; gap: 10px; }
.ztabs { display: flex; justify-content: center; gap: 6px; } .ztabs button { border: 0; cursor: pointer; font: inherit; font-weight: 900; font-size: 16px; padding: 9px 26px; border-radius: 8px; color: #f3dfb4; background: #1c1510e6; box-shadow: inset 0 0 0 1.5px #b8902c88; }
.ztabs button.on { color: #fff; background: linear-gradient(#d9503f, #8e1f17); box-shadow: inset 0 0 0 1.5px var(--gold); }
.zukan-wrap > .hint { text-align: center; }
.zk { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.zc { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 10px 8px; border-radius: 10px; text-align: center; background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 4px #1b1410, 0 8px 14px #0008; }
.zc img { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; background: #e4d6b8; box-shadow: 0 0 0 2px #2a211b; } .zc b { font-size: 15px; } .zc small { font-size: 11px; font-weight: 700; color: #6b5844; line-height: 1.35; }
.zc.no img { filter: brightness(0) opacity(.55); } .zc.no { background: linear-gradient(#d8cdb4, #c4b494); }
.zc.r-UR:not(.no) { box-shadow: 0 0 0 2px #ffd76a, 0 0 0 4px #1b1410, 0 0 18px #ff7a3a99; }
.zst { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 10px; }
.zs { display: flex; gap: 12px; align-items: center; padding: 10px 12px; border-radius: 10px; background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 4px #1b1410, 0 8px 14px #0008; }
.zs .ti { width: 64px; height: 64px; object-fit: contain; filter: grayscale(1) brightness(.4) opacity(.6); } .zs.got .ti { filter: drop-shadow(0 0 8px #ffd76a); }
.zs > div { display: flex; flex-direction: column; } .zs b { font-size: 16px; } .zs small { font-size: 12px; font-weight: 700; color: #6b5844; } .zs .te { color: #7a3a10; }
.tset { padding: 10px 14px; border-radius: 10px; color: #fff4dc; background: #1c1510e6; box-shadow: inset 0 0 0 1.5px #b8902c88; font-weight: 900; } .tset small { display: block; font-weight: 700; color: #f3dfb4; }
.tset.on { background: linear-gradient(90deg, #8e1f17e6, #2a1a12e6); box-shadow: inset 0 0 0 2px var(--gold), 0 0 16px #ffd76a66; }
/* kin shop */
.kin-wrap { width: min(900px, 94vw); margin: 0 auto 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; color: #fff4dc; }
.demo { color: #ffcf6a; font-weight: 800; font-size: 13px; text-align: center; margin: 0; text-shadow: 0 1px 2px #000; }
.packs { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; }
.pack { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 14px 8px; border: 0; border-radius: 10px; cursor: pointer; font: inherit; color: #1f1812;
  background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 4px #1b1410, 0 8px 14px #0008; transition: transform .1s; }
.pack:hover { transform: translateY(-3px); } .pack img { width: 54px !important; height: 54px !important; } .pack b { font-size: 18px; } .pack span { font-weight: 900; color: #fff; background: ${SHU}; border-radius: 14px; padding: 2px 14px; }
.legal { background: #1c1510e6; border-radius: 10px; padding: 8px 14px; box-shadow: inset 0 0 0 1.5px #b8902c55; font-size: 13px; }
.legal summary { cursor: pointer; color: #ffd76a; font-weight: 800; }
/* dialog + toast */
.dlg { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: #0009; animation: fadein .15s; font-family: "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif; }
.dlg-box { width: min(520px, 92vw); max-height: 86vh; overflow-y: auto; padding: 18px 22px; border-radius: 12px; color: #1f1812; background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #1b1410, 0 20px 40px #000c; animation: pop .2s; }
.dlg h3 { margin: 0 0 8px; font-family: "Hiragino Mincho ProN", "Noto Serif JP", serif; letter-spacing: .12em; font-size: 22px; } .dlg h4 { margin: 12px 0 4px; } .dlg p { font-weight: 700; line-height: 1.6; } .dlg .dsm { font-size: 12px; color: #6b5844; }
.drow { display: flex; justify-content: center; gap: 10px; margin-top: 10px; } .dcol { display: flex; flex-direction: column; gap: 8px; }
.ghostb { background: none; border: 0; cursor: pointer; font: inherit; color: #6b5844; text-decoration: underline; }
.dlg .legal { color: #fff4dc; }
table.rates { width: 100%; border-collapse: collapse; font-size: 13px; } table.rates td { padding: 3px 6px; border-bottom: 1px dashed #b8902c55; } table.rates td:last-child { text-align: right; } table.rates .th td { font-weight: 900; color: ${SHU}; padding-top: 8px; }
.toast { position: fixed; left: 50%; bottom: 12vh; transform: translateX(-50%); z-index: 70; padding: 10px 22px; border-radius: 22px; color: #fff4dc; background: #120d0af0; box-shadow: inset 0 0 0 1.5px var(--gold), 0 8px 20px #000a; font-weight: 800; transition: opacity .5s; }
.toast.out { opacity: 0; }
@media (max-width: 760px) {
  .home-nav { gap: 4px; bottom: 2vh; width: 98vw; justify-content: center; } .home-nav button { width: 15vw; height: 92px; padding: 6px 2px; } .home-nav img { width: 40px; height: 40px; } .home-nav b { font-size: 13px; letter-spacing: 0; }
  .home-nav .big { width: 22vw; height: 112px; } .home-nav .big img { width: 52px; height: 52px; } .home-nav .big b { font-size: 20px; } .home-nav small { display: none; }
  .home-ban { top: 120px; } .home-ban img { width: 80px; height: 44px; }
  .map-wrap, .form-cols, .gacha-wrap { grid-template-columns: 1fr; } .map-wrap .stage-panel { height: auto; }
  .ban-list { flex-direction: row; overflow-x: auto; } .ban-tab { flex: 0 0 auto; } .ban-tab img { width: 60px; height: 36px; }
  .ban-btns .go { min-width: 0; font-size: 17px; } .gres { grid-template-columns: repeat(3, 1fr); }
}
/* ===== v4: forms, chapters, 早筆札, 着せ替え, rank, talk ===== */
.ud-left { display: flex; flex-direction: column; align-items: center; gap: 8px; width: min(380px, 40vw); }
.ud-art.far { filter: brightness(0) opacity(.45); }
.ftabs { display: flex; gap: 8px; }
.ftab { border: 0; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 8px; border-radius: 10px; background: #2a211b22; font: inherit; font-weight: 900; font-size: 13px; color: #3a2c22; }
.ftab img { width: 54px; height: 54px; border-radius: 50%; object-fit: cover; background: #e4d6b8; box-shadow: 0 0 0 2px #2a211b; }
.ftab img.evo { box-shadow: 0 0 0 2px ${SHU}, 0 0 10px ${SHU}; }
.ftab.on { background: linear-gradient(#d9503f, #8e1f17); color: #fff; } .ftab.far img { filter: brightness(0) opacity(.5); }
.lore { font-size: 14px; line-height: 1.7; font-weight: 600; background: #fff8e8aa; border-radius: 8px; padding: 8px 12px; width: 100%; box-sizing: border-box; }
.lore b { display: block; color: ${SHU}; font-size: 15px; }
.fl { font-size: 14px; color: #fff; background: #3a2c22; border-radius: 6px; padding: 2px 8px; vertical-align: 4px; letter-spacing: .1em; }
.ul.f2 img { box-shadow: 0 0 0 2px ${SHU}; } .ul.f3 img { box-shadow: 0 0 0 2px #e8c46a, 0 0 8px #e8c46a; }
.evo small { font-weight: 600; color: #6b5844; }
.map-col { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.ctabs { display: flex; gap: 6px; } .ctab { border: 0; cursor: pointer; font: inherit; font-weight: 900; font-size: 14px; padding: 8px 16px; border-radius: 8px; color: #f3dfb4; background: linear-gradient(#45362b, #1c1510); box-shadow: inset 0 0 0 1.5px var(--gold2); }
.ctab.on { color: #fff; background: linear-gradient(#d9503f, #8e1f17); box-shadow: inset 0 0 0 1.5px var(--gold); } .ctab:disabled { opacity: .5; cursor: default; }
.haya { display: flex; align-items: center; gap: 8px; font-size: 13px; background: #e8c46a33; border-radius: 8px; padding: 6px 10px; cursor: pointer; }
.haya img { width: 34px; height: 34px; } .haya span { flex: 1; line-height: 1.3; } .haya small { display: block; color: #6b5844; font-weight: 700; } .haya.none { opacity: .75; }
.haya input { width: 20px; height: 20px; accent-color: ${SHU}; }
#spd { font-size: 14px; font-weight: 900; color: #fff4dc; background: linear-gradient(#d9503f, #8e1f17); padding: 6px 12px; border-radius: 6px; box-shadow: inset 0 0 0 1.5px var(--gold); letter-spacing: .1em; }
#spd.hide { display: none; }
.rank { display: flex; align-items: center; gap: 6px; font-size: 14px; letter-spacing: .05em; position: relative; padding-bottom: 6px; }
.rank img { width: 30px; height: 30px; } .rank b { font-size: 22px; color: #ffe39a; }
.rank i { position: absolute; left: 36px; right: 0; bottom: 0; height: 4px; border-radius: 2px; background: #0008; }
.rank i::after { content: ''; position: absolute; inset: 0; width: var(--w); background: linear-gradient(90deg, #e8c46a, #fff1b8); border-radius: 2px; }
.koma-talk { position: absolute; left: max(20px, 6vw); top: 17vh; max-width: min(340px, 40vw); border: 0; cursor: pointer; text-align: left; font: inherit; font-size: 16px; font-weight: 700; line-height: 1.6;
  color: #1f1812; background: #fbf5e6; padding: 12px 16px; border-radius: 14px; box-shadow: 0 0 0 2px var(--gold2), 0 0 0 4px #1b1410, 0 10px 20px #000a; z-index: 3; }
.koma-talk::after { content: ''; position: absolute; left: 40px; bottom: -12px; border: 8px solid transparent; border-top-color: #fbf5e6; }
.koma-talk.pop { animation: pop .3s; } @keyframes pop { 40% { transform: scale(1.05); } }
.st-other { position: absolute; right: 3vw; bottom: 3vh; height: min(58vh, 480px); filter: drop-shadow(0 8px 12px #000a); pointer-events: none; animation: fadein .3s; }
.st-other.hide, .st-name.hide { display: none; } .st-koma { transition: filter .25s; } .st-koma.dim { filter: brightness(.55) drop-shadow(0 8px 12px #000a); }
.st-text.narr { font-style: normal; color: #3a2c22; }
.zch { margin: 10px 0 0; color: #fff4dc; text-shadow: 0 2px 4px #000; letter-spacing: .15em; text-align: center; }
.zc.foe img { background: #2a211b; } .zc em { color: ${SHU}; font-style: normal; font-weight: 800; }
.rar.r-F { background: #3a2c22; color: #fff; }
.kise-wrap { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 20px; width: min(1240px, 96vw); margin: 0 auto 16px; align-items: center; }
.kise-view { height: 100%; max-height: 74vh; display: flex; justify-content: center; align-items: flex-end; position: relative; }
.kise-view img { max-height: 100%; max-width: 100%; object-fit: contain; filter: drop-shadow(0 10px 16px #000c); animation: fadein .35s; }
.kise-view.r-UR::before { content: ''; position: absolute; inset: 10% 5% 0; background: radial-gradient(ellipse at center 70%, #ffd76a66, transparent 65%); }
.kise-side { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.kise-info { padding: 16px 20px; border-radius: 10px; background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #1b1410, 0 14px 30px #000b; display: flex; flex-direction: column; gap: 6px; }
.kise-info h2 { margin: 0; font-size: 26px; letter-spacing: .1em; display: flex; align-items: center; gap: 10px; }
.krar { font-style: normal; color: #fff; font-weight: 900; font-size: 13px; padding: 2px 9px; border-radius: 6px; box-shadow: inset 0 0 0 1.5px #fff6; }
.kc-lim { color: ${SHU}; font-weight: 900; font-size: 14px; } .kc-eff { font-weight: 900; font-size: 17px; } .kc-how2, .kc-how { color: #6b5844; font-weight: 700; font-size: 14px; }
.kc-act { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.kc-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px; overflow-y: auto; }
.kc { position: relative; border: 0; cursor: pointer; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 4px 8px; border-radius: 10px; background: linear-gradient(#fbf5e6, #e4d4b0); box-shadow: 0 0 0 2px #2a211b; }
.kc img { height: 110px; object-fit: contain; } .kc b { font-size: 13px; } .kc .krar { position: absolute; left: 6px; top: 6px; }
.kc em { position: absolute; right: 4px; top: 6px; font-style: normal; font-size: 11px; font-weight: 900; color: #fff; background: ${SHU}; border-radius: 6px; padding: 1px 6px; }
.kc.sel { box-shadow: 0 0 0 3px ${SHU}, 0 0 14px #e8c46a; } .kc.no img { filter: grayscale(.9) brightness(.7); }
.kc.r-UR { background: linear-gradient(#fff3cf, #e8c46a); } .kc.r-SR { background: linear-gradient(#fbf0d8, #e2cfa0); }
@media (max-width: 800px) { .kise-wrap { grid-template-columns: 1fr; overflow-y: auto; } .kise-view { max-height: 40vh; } .koma-talk { top: 12vh; font-size: 14px; } }
/* ===== くじ reveal ===== */
.gd-wrap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; background: radial-gradient(ellipse at center, #1b1410cc, #050403f2); overflow: hidden; }
.gd-intro { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; cursor: pointer; transition: opacity .4s; z-index: 2; }
.gd-intro p { color: #f3dfb4; font-size: 20px; letter-spacing: .4em; animation: blink 1.2s infinite; } @keyframes blink { 50% { opacity: .35; } }
.gd-scroll { position: relative; width: 300px; height: 74px; border-radius: 37px; background: linear-gradient(#f6ecd4, #c9b48a 60%, #8a7450); box-shadow: 0 0 0 4px #3a2c22, 0 14px 30px #000; animation: drop 1s cubic-bezier(.3,1.6,.5,1) both, wob 1.6s .9s infinite; }
.gd-scroll i { position: absolute; left: 50%; top: 50%; width: 54px; height: 54px; margin: -27px; border-radius: 50%; box-shadow: 0 0 0 3px #1b1410, 0 0 30px var(--g); background: radial-gradient(circle at 35% 30%, #fff8, var(--g) 45%, #0006); }
.gd-scroll span { position: absolute; inset: -40px -60px; border-radius: 50%; background: radial-gradient(closest-side, var(--g), transparent); opacity: .35; animation: glow 1.2s infinite alternate; }
.s-R { --g: #6f9fd0; } .s-SR { --g: #f0c24a; } .s-UR { --g: #ff4a2a; }
@keyframes drop { from { transform: translateY(-80vh) rotate(-8deg); } } @keyframes wob { 50% { transform: rotate(1.5deg) scale(1.02); } } @keyframes glow { to { opacity: .75; } }
.gd-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; max-width: 980px; opacity: 0; transform: scale(.9); transition: .4s; }
.gd-btns { display: flex; gap: 12px; opacity: 0; transition: .4s; } .gd-btns .hide { display: none; }
.gd-wrap.ready .gd-intro { opacity: 0; pointer-events: none; } .gd-wrap.ready .gd-grid, .gd-wrap.ready .gd-btns { opacity: 1; transform: none; }
.gs { position: relative; border: 0; padding: 0; background: none; cursor: pointer; width: 150px; height: 210px; perspective: 600px; font: inherit; }
.single .gs { width: 300px; height: 400px; }
.gs-roll, .gs-open { position: absolute; inset: 0; border-radius: 10px; backface-visibility: hidden; transition: transform .45s; }
.gs-roll { background: linear-gradient(90deg, #8a7450, #f6ecd4 15%, #e8d8b0 85%, #8a7450); box-shadow: 0 0 0 3px #3a2c22, 0 0 24px var(--g), 0 8px 16px #000a; }
.gs-seal { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff8, var(--g) 45%, #0006); box-shadow: 0 0 0 3px #1b1410, 0 0 22px var(--g); transition: .3s; }
.single .gs-seal { width: 80px; height: 80px; margin: -40px; }
.gs.upg .gs-seal { animation: upg .7s; } @keyframes upg { 40% { transform: scale(1.6); filter: brightness(2); } 60% { transform: scale(.8); } }
.gs.shake .gs-roll { animation: shk .12s 7; } @keyframes shk { 50% { transform: translate(3px, -2px) rotate(1deg); } }
.gs-open { transform: rotateY(180deg); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; padding: 8px 4px; background: linear-gradient(#fbf5e6, #e4d4b0); box-shadow: 0 0 0 3px #3a2c22; }
.gs-open img { flex: 1; min-height: 0; max-width: 100%; object-fit: contain; filter: drop-shadow(0 4px 4px #000a); } .gs-open b { font-size: 14px; } .single .gs-open b { font-size: 22px; }
.gs-open em { position: absolute; top: 6px; right: 6px; font-style: normal; font-weight: 900; font-size: 12px; color: #fff; background: ${SHU}; border-radius: 6px; padding: 1px 6px; }
.gs.open .gs-roll { transform: rotateY(-180deg); } .gs.open .gs-open { transform: none; }
.gs.open.r-SR .gs-open { background: linear-gradient(#fff3cf, #e8c46a); box-shadow: 0 0 0 3px #b8902c, 0 0 20px #f0c24a; }
.gs.open.r-UR .gs-open { background: linear-gradient(#ffe7c8, #ff8a5a); box-shadow: 0 0 0 3px #ffd76a, 0 0 36px #ff4a2a; animation: urp 1.2s; } @keyframes urp { 20% { transform: scale(1.12); } }
.gd-flash { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle, #fff, #ffd76a 30%, transparent 70%); opacity: 0; }
.gd-flash.on { animation: fl 1.1s; } @keyframes fl { 15% { opacity: .95; } }
.pool-wrap { flex: 1; min-height: 0; width: min(900px, 96vw); margin: 0 auto 16px; display: flex; flex-direction: column; gap: 10px; }
.pool-top { display: flex; justify-content: space-between; align-items: center; color: #fff4dc; font-weight: 900; font-size: 18px; text-shadow: 0 2px 4px #000; }
.pool-list { overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
.pi { display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 10px; background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 4px #1b1410; }
.pi img { width: 60px; height: 60px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2px #2a211b; } .pi > div { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 2px; } .pi small { color: #6b5844; font-weight: 700; }
.pi em { font-style: normal; color: #fff; background: ${SHU}; border-radius: 6px; padding: 0 6px; font-weight: 900; }
.pi.r-UR { background: linear-gradient(#fff3cf, #f0c890); } .pi.r-SR { background: linear-gradient(#fbf0d8, #ead7a8); }
/* ===== chapter select / 絵巻 strip ===== */
.ch-wrap { flex: 1; min-height: 0; display: flex; gap: 18px; align-items: center; padding: 10px 4vw 24px; overflow-x: auto; scroll-snap-type: x mandatory; }
.chc { flex: none; scroll-snap-align: center; position: relative; width: min(380px, 70vw); height: min(62vh, 480px); border: 0; cursor: pointer; border-radius: 14px; background: #2a211b center / cover;
  box-shadow: 0 0 0 3px var(--gold2), 0 0 0 7px #120d0a, 0 18px 36px #000c; display: flex; flex-direction: column; justify-content: flex-end; padding: 18px; text-align: left; color: #fff4dc; font: inherit; overflow: hidden; transition: transform .2s; }
.chc::before { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 35%, #0d0a08ee); }
.chc > * { position: relative; } .chc:hover { transform: translateY(-6px); }
.chc-t { font-family: "Hiragino Mincho ProN", "Noto Serif CJK JP", serif; font-size: 28px; font-weight: 900; letter-spacing: .12em; text-shadow: 0 2px 6px #000; }
.chc-s { font-size: 14px; font-weight: 700; color: #f3dfb4; margin-top: 6px; }
.chc em { position: absolute; top: 14px; right: 14px; font-style: normal; font-weight: 900; color: #fff; background: ${SHU}; border-radius: 8px; padding: 3px 10px; transform: rotate(6deg); box-shadow: 0 0 0 2px var(--gold); }
.chc.lock { cursor: default; background: repeating-linear-gradient(45deg, #1b1612, #1b1612 12px, #221b16 12px, #221b16 24px); justify-content: center; align-items: center; text-align: center; }
.chc.lock .chc-t { font-size: 56px; opacity: .5; } .chc.lock:hover { transform: none; }
.chc.extra { box-shadow: 0 0 0 3px #7a6ad0, 0 0 0 7px #120d0a, 0 0 30px #5a4ad088; }
.scr-map { background: #120d0a; }
.emaki { position: absolute; inset: 0; background: center / cover; }
.emaki::after { content: ''; position: absolute; inset: 0; background: linear-gradient(#0d0a08aa, transparent 18%, transparent 55%, #0d0a08dd); pointer-events: none; }
.emaki-scroll { position: absolute; left: 0; right: 0; top: 70px; bottom: 34vh; overflow-x: auto; overflow-y: hidden; z-index: 1; scrollbar-width: thin; }
.emaki-strip { position: relative; height: 100%; }
.emaki-path { position: absolute; left: 0; top: 0; height: 100%; overflow: visible; pointer-events: none; }
.emaki-path path { fill: none; stroke: #1b1410; stroke-width: 7; stroke-linecap: round; stroke-dasharray: 2 16; opacity: .8; }
.pg { position: absolute; transform: translate(-50%, -50%); border: 0; background: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 4px; font: inherit; }
.pg .dot { width: 54px; height: 54px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; color: #fff4dc;
  background: radial-gradient(circle at 35% 30%, #4a3a2e, #120d0a); box-shadow: 0 0 0 3px var(--gold), 0 0 0 6px #120d0a, 0 6px 12px #000a; transition: transform .15s; }
.pg.key .dot { width: 70px; height: 70px; font-size: 24px; background: radial-gradient(circle at 35% 30%, #d9503f, #6e140e); }
.pg.done .dot { background: radial-gradient(circle at 35% 30%, #6a5a3e, #2a211b); color: #e8c46a; }
.pg.next .dot { animation: pulse 1.4s infinite; }
.pg.on .dot { transform: scale(1.18); box-shadow: 0 0 0 3px #fff4dc, 0 0 0 7px ${SHU}, 0 0 24px #ffd76a; }
.pg .lbl { font-size: 13px; font-weight: 900; color: #fff4dc; white-space: nowrap; text-shadow: 0 1px 2px #000, 0 0 8px #000; background: #0d0a0899; padding: 1px 8px; border-radius: 6px; }
.pg-t { position: absolute; top: -26px; right: -18px; width: 34px; height: 34px; filter: brightness(0) opacity(.55) drop-shadow(0 0 2px #fff8); } .pg-t.got { filter: drop-shadow(0 2px 3px #000); }
.pg-r { position: absolute; top: -22px; font-style: normal; font-size: 11px; font-weight: 900; color: #fff; background: #5a4ad0; border-radius: 6px; padding: 1px 6px; white-space: nowrap; }
.pg.veil { pointer-events: none; opacity: .55; } .pg.veil .dot { background: #0d0a08; color: #8a7a60; box-shadow: 0 0 0 3px #5a4a3a, 0 0 0 6px #0d0a08; filter: blur(.5px); }
.st-sheet { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); width: min(980px, 96vw); z-index: 2; padding: 14px 20px; border-radius: 12px; display: flex; flex-direction: column; gap: 8px;
  background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #1b1410, 0 14px 30px #000b; color: #1f1812; animation: up .3s; }
@keyframes up { from { transform: translate(-50%, 30px); opacity: 0; } }
.sh-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; } .sh-head h2 { margin: 0; font-size: 26px; letter-spacing: .1em; }
.sh-head .rec { font-weight: 800; font-size: 14px; display: flex; align-items: center; gap: 4px; } .sh-head .rec img { width: 22px; } .rec.done { color: ${SHU}; }
.sh-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; } .sh-row .enemies { margin: 0; padding: 0; list-style: none; display: flex; gap: 8px; flex: 1; }
.sh-row .enemies li { display: flex; flex-direction: column; align-items: center; font-size: 11px; font-weight: 800; }
.sh-row .enemies img { width: 50px; height: 50px; border-radius: 50%; object-fit: cover; background: #2a211b; box-shadow: 0 0 0 2px #2a211b; } .enemies img.unk { filter: brightness(0) opacity(.7); }
.ura img.unk { filter: brightness(0) opacity(.5); }
.rule { background: #5a4ad022; border-radius: 8px; padding: 6px 10px; font-size: 14px; font-weight: 700; } .rule b { color: #4a3ab0; margin-right: 8px; }
.sh-foot { display: flex; gap: 10px; align-items: center; justify-content: flex-end; } .sh-foot .haya { margin-right: auto; }
.sh-foot .go.big { font-size: 24px; padding: 12px 44px; background: linear-gradient(#d9503f, #8e1f17); display: flex; flex-direction: column; align-items: center; line-height: 1.1; }
.sh-foot .go.big small { font-size: 13px; display: flex; align-items: center; gap: 2px; } .sh-foot .go.big img { width: 18px; }
.home-nav .veil { opacity: .7; filter: grayscale(1); } .home-nav .veil .q { font-size: 40px; font-weight: 900; color: #8a7a60; height: 64px; display: flex; align-items: center; }
@media (max-width: 800px) { .emaki-scroll { bottom: 44vh; } .sh-foot { flex-wrap: wrap; } .sh-row .enemies img { width: 40px; height: 40px; } }
/* ===== 図鑑: a book ===== */
.book-wrap { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 0 3vw 20px; }
.book { position: relative; display: grid; grid-template-columns: 1fr 1fr; width: min(1120px, 94vw); height: min(76vh, 620px); border-radius: 8px 14px 14px 8px; perspective: 1400px;
  background: #5a2a1a; padding: 14px 16px 14px 14px; box-shadow: inset 0 0 0 3px #3a1a10, 0 0 0 2px var(--gold2), 0 24px 50px #000d; }
.book::after { content: ''; position: absolute; left: 50%; top: 14px; bottom: 14px; width: 30px; margin-left: -15px; background: linear-gradient(90deg, transparent, #0004 40%, #0006 50%, #0004 60%, transparent); pointer-events: none; }
.bpage { position: relative; min-height: 0; background: #f6ecd4 url() ; padding: 18px 22px; display: flex; flex-direction: column; gap: 10px;
  background-image: radial-gradient(ellipse at center, #fbf5e6, #e9dcbc); box-shadow: inset 0 0 30px #a08a5a55; }
.bpage.left { border-radius: 4px 0 0 4px; } .bpage.right { border-radius: 0 4px 4px 0; }
.book.flipn .bpage.right, .book.flipp .bpage.left { animation: flip .22s ease-in forwards; transform-origin: left; }
.book.flipp .bpage.left { transform-origin: right; } @keyframes flip { to { transform: rotateY(-70deg); opacity: .3; } }
.bm { position: absolute; right: -54px; top: 40px; display: flex; flex-direction: column; gap: 8px; }
.bm button { width: 56px; padding: 10px 4px; border: 0; border-radius: 0 8px 8px 0; cursor: pointer; font: inherit; font-weight: 900; color: #fff4dc; background: linear-gradient(90deg, #6a4a30, #8a6a48); writing-mode: vertical-rl; letter-spacing: .2em; box-shadow: 0 4px 8px #0008; }
.bm button small { font-size: 11px; letter-spacing: 0; margin-top: 6px; } .bm button.on { background: linear-gradient(90deg, #8e1f17, #d9503f); transform: translateX(6px); }
.zgrid { flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); gap: 10px; min-height: 0; }
.zb { position: relative; border: 0; cursor: pointer; font: inherit; border-radius: 8px; background: #fff8e8aa; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; box-shadow: inset 0 0 0 1.5px #a08a5a88; padding: 6px; }
.zb img { width: min(84px, 8vw); height: min(84px, 8vw); border-radius: 50%; object-fit: cover; background: #e4d6b8; box-shadow: 0 0 0 2px #2a211b; } .zb b { font-size: 13px; }
.zb.no img { filter: brightness(0) opacity(.5); } .zb.no b { color: #8a7a60; } .zb.on { box-shadow: inset 0 0 0 3px ${SHU}; background: #fff; }
.zb.r-UR img { box-shadow: 0 0 0 2px #ffd76a, 0 0 10px #ff7a3a; } .zb.r-SR img { box-shadow: 0 0 0 2px #e8c46a; }
.zb em { position: absolute; top: 6px; right: 8px; width: 22px; height: 22px; border-radius: 50%; background: ${SHU}; color: #fff; font-style: normal; font-weight: 900; display: flex; align-items: center; justify-content: center; animation: pulse 1.2s infinite; }
.bnav { display: flex; justify-content: center; align-items: center; gap: 16px; font-weight: 900; } .bnav button { border: 0; background: none; font-size: 22px; cursor: pointer; color: #5a2a1a; } .bnav button:disabled { opacity: .25; }
.zdetail { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
.zd-art { height: 46%; min-height: 160px; display: flex; align-items: flex-end; } .zd-art img { max-height: 100%; max-width: 100%; object-fit: contain; filter: drop-shadow(0 6px 8px #0006); }
.zd-art img.unk { filter: brightness(0) opacity(.45); width: 160px; border-radius: 50%; } .zd-art.t img { max-height: 160px; }
.zdetail h2 { margin: 0; font-size: 26px; letter-spacing: .1em; } .zd-sub { font-weight: 800; color: #6b5844; font-size: 14px; }
.zdetail p { margin: 0; line-height: 1.8; font-weight: 600; font-size: 15px; } .zd-more { color: #8a7a60; font-size: 13px !important; } .zd-got { color: #8a7a60; font-weight: 800; }
.zdetail .go img { width: 24px; vertical-align: -6px; margin-right: 4px; }
@media (max-width: 800px) { .book { grid-template-columns: 1fr; grid-template-rows: 1fr 1fr; height: 82vh; } .bm { right: auto; left: 0; top: -40px; flex-direction: row; } .bm button { writing-mode: horizontal-tb; width: auto; padding: 6px 12px; border-radius: 8px 8px 0 0; } .book::after { display: none; } }
/* ===== 強化: rarity tabs + side-scrolling panels ===== */
.utabs { display: flex; justify-content: center; gap: 6px; margin-bottom: 6px; }
.utabs button { border: 0; cursor: pointer; font: inherit; font-weight: 900; font-size: 16px; padding: 9px 26px; border-radius: 8px; color: #f3dfb4; background: linear-gradient(#45362b, #1c1510); box-shadow: inset 0 0 0 1.5px var(--gold2); }
.utabs button.on { color: #fff; background: linear-gradient(#d9503f, #8e1f17); box-shadow: inset 0 0 0 1.5px var(--gold); }
.utabs .t-UR.on { background: linear-gradient(#ff8a5a, #c8321a); } .utabs .t-SR.on { background: linear-gradient(#e8c46a, #a87a1a); } .utabs .t-R.on { background: linear-gradient(#6f9fd0, #2f5d8a); }
.urow { flex: 1; min-height: 0; display: flex; gap: 18px; overflow-x: auto; padding: 10px 4vw 22px; scroll-snap-type: x proximity; }
.upanel { flex: none; width: min(340px, 82vw); scroll-snap-align: center; display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 14px 16px; border-radius: 12px; text-align: center;
  background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #1b1410, 0 14px 30px #000b; color: #1f1812; overflow-y: auto; }
.upanel.flash { animation: evo 1.2s; }
.upanel.lock { justify-content: center; background: repeating-linear-gradient(45deg, #2a211b, #2a211b 12px, #30261f 12px, #30261f 24px); color: #a08a6a; }
.up-lock { display: flex; flex-direction: column; align-items: center; gap: 10px; font-weight: 800; } .up-lock span { font-size: 80px; font-weight: 900; opacity: .5; }
.up-art { height: 30%; min-height: 120px; flex: none; display: flex; align-items: flex-end; justify-content: center; } .up-art img { max-height: 100%; max-width: 100%; object-fit: contain; filter: drop-shadow(0 6px 8px #0006); }
.up-art.evo img { filter: drop-shadow(0 0 12px ${SHU}) drop-shadow(0 6px 8px #0006); } .up-art.gold img { filter: drop-shadow(0 0 16px #e8c46a) drop-shadow(0 6px 8px #0006); }
.up-name { display: flex; align-items: center; gap: 8px; } .up-name b { font-size: 22px; letter-spacing: .1em; font-family: "Hiragino Mincho ProN", "Noto Serif CJK JP", serif; }
.up-forms { display: flex; gap: 8px; } .fchip { display: flex; flex-direction: column; align-items: center; font-size: 11px; font-weight: 800; opacity: .6; } .fchip.on { opacity: 1; }
.fchip img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 2px #2a211b; } .fchip i { font-style: normal; }
.fchip.q b { width: 40px; height: 40px; border-radius: 50%; background: #2a211b; color: #8a7a60; display: flex; align-items: center; justify-content: center; font-size: 22px; }
.up-stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; width: 100%; } .up-stats span { display: flex; flex-direction: column; font-size: 11px; font-weight: 700; color: #6b5844; background: #fff8e8aa; border-radius: 6px; padding: 4px 2px; }
.up-stats b { font-size: 16px; color: #1f1812; } .up-stats small { font-size: 11px; color: #8a7a60; }
.up-road { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; } .up-road .rd { font-size: 12px; font-weight: 800; background: #2a211b18; border-radius: 6px; padding: 3px 8px; color: #8a7a60; }
.up-road .rd.on { background: #b8322a1f; color: ${SHU}; } .up-road .rd i { font-style: normal; margin-right: 4px; }
.upanel .go { width: 100%; } .upanel .go img { width: 22px; vertical-align: -5px; }
.up-next { font-size: 13px; font-weight: 700; color: #6b5844; display: flex; flex-direction: column; gap: 6px; align-items: center; } .up-next i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; } .up-next.done { color: ${SHU}; font-weight: 900; }
.res-tiles { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; max-width: 760px; }
.rt { width: 112px; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 6px; border-radius: 10px; background: #fff8e8; box-shadow: inset 0 0 0 1.5px #a08a5a88; animation: tile .45s both; text-align: center; }
.rt img { width: 56px; height: 56px; object-fit: contain; filter: drop-shadow(0 3px 3px #0006); } .rt small { font-size: 11px; font-weight: 800; color: #6b5844; } .rt b { font-size: 15px; font-weight: 900; }
.rt.hl { background: linear-gradient(#fff3cf, #f0d890); box-shadow: inset 0 0 0 2px #e8c46a; }
.rt.big { width: 150px; background: linear-gradient(#fff3cf, #e8c46a); box-shadow: inset 0 0 0 2px #b8902c, 0 0 18px #ffd76a; } .rt.big img { width: 96px; height: 96px; }
@keyframes tile { from { opacity: 0; transform: translateY(14px) scale(.8); } }
.res-card { min-width: 0; max-width: 820px; }
button.rank { border: 0; background: #0006; color: inherit; font: inherit; cursor: pointer; border-radius: 20px; padding: 3px 14px 8px 6px; box-shadow: inset 0 0 0 1.5px var(--gold2); }
.koma-wrap { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: 20px; width: min(1180px, 96vw); margin: 0 auto 16px; align-items: center; }
.koma-fig { height: 100%; max-height: 76vh; display: flex; justify-content: center; align-items: flex-end; } .koma-fig img { max-height: 100%; max-width: 100%; object-fit: contain; filter: drop-shadow(0 10px 16px #000c); animation: kbreath 4s ease-in-out infinite; transform-origin: bottom; }
@keyframes kbreath { 50% { transform: scaleY(1.008) rotate(.4deg); } }
.koma-side { display: flex; flex-direction: column; gap: 10px; min-height: 0; overflow-y: auto; }
.koma-card { padding: 16px 20px; border-radius: 10px; background: linear-gradient(#fbf5e6, #efe2c4); box-shadow: 0 0 0 2px var(--gold2), 0 0 0 5px #1b1410, 0 14px 30px #000b; display: flex; flex-direction: column; gap: 10px; }
.koma-card h2 { margin: 0; letter-spacing: .15em; }
.krank { display: flex; align-items: center; gap: 10px; font-weight: 800; } .krank img { width: 40px; } .krank b { font-size: 26px; color: ${SHU}; } .krank small { color: #6b5844; }
.kxp { flex: 1; height: 10px; border-radius: 5px; background: #2a211b33; position: relative; } .kxp i { position: absolute; inset: 0; width: var(--w); border-radius: 5px; background: linear-gradient(90deg, #e8c46a, #d9503f); }
.kstat { display: flex; gap: 8px; } .kstat span { flex: 1; display: flex; flex-direction: column; font-size: 12px; font-weight: 700; color: #6b5844; background: #fff8e8aa; border-radius: 8px; padding: 6px 10px; } .kstat b { font-size: 17px; color: #1f1812; }
.knext { font-weight: 800; color: #4a3ab0; background: #5a4ad018; border-radius: 8px; padding: 6px 10px; font-size: 14px; }
.wz-h { margin: 6px 0 0; color: #fff4dc; text-shadow: 0 2px 4px #000; letter-spacing: .12em; } .wz-h small { font-size: 13px; color: #f3dfb4; }
.wz-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
.wz { position: relative; border: 0; cursor: pointer; font: inherit; text-align: left; display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border-radius: 10px; background: linear-gradient(#fbf5e6, #e4d4b0); box-shadow: 0 0 0 2px #2a211b; }
.wz b { font-size: 18px; letter-spacing: .1em; font-family: "Hiragino Mincho ProN", "Noto Serif CJK JP", serif; } .wz small { font-weight: 700; color: #5a4a3a; }
.wz.on { box-shadow: 0 0 0 3px ${SHU}, 0 0 14px #e8c46a; } .wz em { position: absolute; top: 8px; right: 10px; font-style: normal; font-size: 11px; font-weight: 900; color: #fff; background: ${SHU}; border-radius: 6px; padding: 1px 6px; }
.wz.lock { cursor: default; background: repeating-linear-gradient(45deg, #2a211b, #2a211b 10px, #30261f 10px, #30261f 20px); color: #a08a6a; box-shadow: none; } .wz.lock small { color: #a08a6a; }
@media (max-width: 800px) { .koma-wrap { grid-template-columns: 1fr; overflow-y: auto; } .koma-fig { max-height: 36vh; } }
ruby rt { font-size: .5em; letter-spacing: 0; font-weight: 700; opacity: .9; } ruby { ruby-align: center; }
`;
document.head.appendChild(css);

// ---------- Workbench save sync (only when served from /api/wapp/bokushu/play/…). savedAt = last-writer-wins key ----------
const Remote = {
  on: /\/api\/wapp\/bokushu\/play\//.test(location.pathname),
  url: location.pathname.replace(/\/play\/.*$/, '/save'),
  t: 0,
  adopt(save) {   // server copy is newer: take it and rebuild everything derived from the save
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
    Meta.S = null; Meta.load(); prepBattle(); if (App.cur && !['battle', 'title', 'story'].includes(App.cur)) App.refresh(App.cur);
  },
  async pull() {
    if (!this.on) return;
    try {
      const d = await (await fetch(this.url, { cache: 'no-store' })).json();
      if (d.save && d.savedAt > (Meta.S.savedAt || 0)) this.adopt(d.save);
      else if ((Meta.S.savedAt || 0) > d.savedAt) this.push();
    } catch (e) { /* offline: keep playing on the local save */ }
  },
  queue() { if (!this.on || this.t) return; this.t = setTimeout(() => { this.t = 0; this.push(); }, 4000); },
  push(keepalive) {
    if (!this.on) return;
    if (this.t) { clearTimeout(this.t); this.t = 0; }
    fetch(this.url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ save: Meta.S, savedAt: Meta.S.savedAt || 0 }), keepalive: !!keepalive })
      .then(r => { if (r.status === 409) return r.json().then(d => { if (d.save && App.cur !== 'battle') { this.adopt(d.save); toast('別の端末のセーブを読み込みました'); } }); })
      .catch(() => {});
  },
};
addEventListener('pagehide', () => { if (Remote.t) Remote.push(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && Remote.t) Remote.push(true); else if (!document.hidden) Remote.pull(); });

// ---------- boot ----------
Meta.load();
prepBattle();
Pay.resume();
Remote.pull();
if (!Q.has('auto') && !Q.has('poses')) App.show('title');
else { App.cur = 'battle'; document.getElementById('scr-battle').classList.remove('hide'); bgc.classList.add('hide'); }
