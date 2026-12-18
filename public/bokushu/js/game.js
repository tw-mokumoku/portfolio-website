// 墨守絵巻 — motion prototype. Everything is drawn by code as a jointed
// "cut-out" rig: limbs are brush strokes on bones, poses are keyframes,
// attacks are windup → fast strike → recover, with hitstop and knockback.
'use strict';

const WALK_K = .72;   // overall marching pace
const W = 1280, H = 720, GROUND = 578, WW = 2400, US = 1.3;
const INK = '#1d1915', INK2 = '#4a4038', PAPER = '#efe5cf', SHU = '#b8322a';
const cv = document.getElementById('cv');
let ctx = cv.getContext('2d');
const Q = new URLSearchParams(location.search);

// ---------- math ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 4);
const easeIn = t => t * t * t;
const vec = (a, l) => [Math.sin(a) * l, Math.cos(a) * l]; // 0 = down, +a = forward
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- poses ----------
// lean: torso tilt (+forward). hx/hy: hip offset. f*/b*: front/back leg (thigh, knee bend)
// fa/ba: front/back arm (upper, elbow bend). w: weapon angle.
const P0 = { lean: 0, hx: 0, hy: 0, f1: .05, f2: .05, b1: -.05, b2: .05, fa1: .35, fa2: .5, ba1: .15, ba2: .4, w: 2.4, rot: 0 };
const pose = o => Object.assign({}, P0, o);
const POSES = {
  sword: {
    idle: pose({ fa1: .55, fa2: .9, ba1: .35, ba2: .8, w: 2.5, f1: .2, b1: -.2, b2: .15 }),
    wind: pose({ lean: -.18, hx: -3, fa1: 3.5, fa2: .7, ba1: 3.2, ba2: .9, w: 4.1, f1: .3, b1: -.35, b2: .2 }),
    hit: pose({ lean: .32, hx: 6, hy: 3, fa1: 1.25, fa2: .1, ba1: 1.0, ba2: .3, w: 1.35, f1: .85, f2: .35, b1: -.6, b2: .1 }),
  },
  spear: {
    idle: pose({ fa1: .7, fa2: .9, ba1: .5, ba2: 1.1, w: 1.62, f1: .25, b1: -.25, b2: .1 }),
    wind: pose({ lean: -.12, hx: -6, fa1: .25, fa2: 1.4, ba1: .05, ba2: 1.7, w: 1.6, f1: .35, b1: -.4, b2: .25 }),
    hit: pose({ lean: .28, hx: 9, hy: 2, fa1: 1.52, fa2: 0, ba1: 1.35, ba2: .25, w: 1.57, f1: .9, f2: .3, b1: -.65, b2: .05 }),
  },
  bow: {
    idle: pose({ fa1: .5, fa2: .5, ba1: .25, ba2: .5, w: 3.14, f1: .15, b1: -.15 }),
    wind: pose({ lean: -.08, hx: -2, fa1: 1.57, fa2: 0, ba1: 1.3, ba2: 2.7, w: 3.14, f1: .3, b1: -.3, b2: .15 }),
    hit: pose({ lean: -.02, fa1: 1.6, fa2: 0, ba1: .55, ba2: 1.4, w: 3.14, f1: .3, b1: -.3, b2: .15 }),
  },
  shield: {
    idle: pose({ fa1: 1.0, fa2: .6, ba1: .4, ba2: .9, w: 2.2, f1: .25, b1: -.25, b2: .1 }),
    wind: pose({ lean: -.15, hx: -5, fa1: .7, fa2: 1.1, ba1: .3, ba2: 1.0, w: 2.4, f1: .35, b1: -.4, b2: .2 }),
    hit: pose({ lean: .3, hx: 10, hy: 2, fa1: 1.55, fa2: .1, ba1: .8, ba2: .6, w: 2.2, f1: .8, f2: .3, b1: -.6 }),
  },
  claw: {
    idle: pose({ lean: .25, fa1: .9, fa2: .6, ba1: .7, ba2: .6, f1: .3, f2: .3, b1: -.2, b2: .3 }),
    wind: pose({ lean: -.1, hx: -4, fa1: 2.9, fa2: .5, ba1: 2.6, ba2: .5, f1: .4, f2: .2, b1: -.4, b2: .3 }),
    hit: pose({ lean: .55, hx: 8, hy: 4, fa1: .9, fa2: .2, ba1: .6, ba2: .3, f1: .9, f2: .4, b1: -.6, b2: .2 }),
  },
  club: {
    idle: pose({ lean: .15, fa1: .5, fa2: .7, ba1: .3, ba2: .6, w: 2.7, f1: .3, b1: -.3, b2: .2 }),
    wind: pose({ lean: -.3, hx: -6, fa1: 3.7, fa2: .5, ba1: 3.3, ba2: .6, w: 4.3, f1: .4, b1: -.5, b2: .3 }),
    hit: pose({ lean: .5, hx: 10, hy: 6, fa1: 1.0, fa2: .1, ba1: .8, ba2: .2, w: .9, f1: 1.0, f2: .5, b1: -.7, b2: .1 }),
  },
};
POSES.crawl = {
  idle: pose({ lean: 1.05, hy: 10, fa1: .1, fa2: .2, ba1: -.1, ba2: .2, f1: .6, f2: 1.2, b1: -.3, b2: 1.0 }),
  wind: pose({ lean: .7, hx: -6, hy: 8, fa1: 1.4, fa2: .3, ba1: 1.1, ba2: .3, f1: .8, f2: 1.4, b1: -.5, b2: 1.2 }),
  hit: pose({ lean: 1.25, hx: 12, hy: 10, fa1: 1.0, fa2: 0, ba1: .8, ba2: 0, f1: 1.0, f2: .6, b1: -.8, b2: .4 }),
};
POSES.screen = POSES.shield;
POSES.brush = POSES.club;
const KNOCK = pose({ lean: -.7, fa1: 2.6, fa2: .4, ba1: 2.9, ba2: .5, f1: .9, f2: .6, b1: .5, b2: .8, w: 3.6 });
const DOWN = pose({ lean: -.2, fa1: 1.2, fa2: .3, ba1: 2.4, ba2: .3, f1: .3, f2: .2, b1: .1, b2: .3 });

function mix(a, b, t) {
  const o = {};
  for (const k in a) o[k] = lerp(a[k], b[k], t);
  return o;
}

// ---------- unit definitions (original) ----------
const DEFS = {
  fude:  { name: '鍬の百姓', cost: 60, cd: 2.2, hp: 130, atk: 24, range: 46, speed: 62, rate: 1.05, wu: .26, st: .07, rc: .3, kb: 3, w: 'sword', hat: 'jingasa', s: 1, col: '#3b4f66', star: 1, stop: { tr: '獣', p: .3, t: 1.4 }, abil: '獣の動きを止める（30%）' },
  yari:  { name: '竿の漁師', cost: 140, cd: 4, hp: 170, atk: 34, range: 96, speed: 48, rate: 1.4, wu: .34, st: .08, rc: .38, kb: 3, w: 'spear', hat: 'band', s: 1.04, col: '#36553f', star: 2, vs: { '獣': 1.8 }, abil: '獣にめっぽう強い' },
  yumi:  { name: '猟師の娘', cost: 170, cd: 5, hp: 85, atk: 28, range: 300, speed: 52, rate: 1.9, wu: .55, st: .06, rc: .45, kb: 2, w: 'bow', hat: 'eboshi', s: 1, col: '#6a3f52', star: 3, kbc: { tr: '濃', p: .3 }, abil: '濃い滲みをふっとばす（30%）' },
  tate:  { name: '鍋蓋の婆', cost: 90, cd: 3, hp: 460, atk: 9, range: 38, speed: 36, rate: 1.6, wu: .3, st: .1, rc: .4, kb: 4, w: 'shield', hat: 'kabuto', s: 1.12, col: '#5b4632', star: 1, vs: { '硬': 1.5 }, abil: '硬い滲みに強い' },
  kami:  { name: '紙の子', cost: 45, cd: 1.6, hp: 95, atk: 9, range: 34, speed: 70, rate: 1.0, wu: .2, st: .07, rc: .25, kb: 2, w: 'sword', hat: 'none', s: .82, col: '#8a7a60', star: 1, abil: '安くてすぐ出せる壁' },
  byobu: { name: '戸板の大工', cost: 160, cd: 7, hp: 1100, atk: 14, range: 44, speed: 30, rate: 1.8, wu: .32, st: .1, rc: .45, kb: 3, w: 'screen', hat: 'kabuto', s: 1.2, col: '#6b5a3a', star: 2, tough: { '硬': .5, '濃': .6 }, abil: '硬い・濃い滲みに打たれ強い' },
  daihitsu: { name: '箒の小僧', cost: 420, cd: 13, hp: 650, atk: 130, range: 78, speed: 34, rate: 3.2, wu: .7, st: .1, rc: .6, kb: 3, w: 'brush', hat: 'bald', s: 1.3, col: '#5a2f2a', star: 3, area: 80, vs: { '濃': 2.5 }, abil: '範囲攻撃・濃い滲みに超ダメージ' },
  // gacha units (絵巻くじ): rar R 良筆 / SR 名筆 / UR 神筆. `shot` = ranged projectile look; with `area` it splashes on impact.
  kaeru: { name: '池の蛙', cost: 75, cd: 2, hp: 140, atk: 22, range: 60, speed: 88, rate: .9, wu: .22, st: .07, rc: .28, kb: 3, w: 'spear', hat: 'none', s: .9, col: '#4a7a3a', star: 1, rar: 'R', gacha: 1, abil: '足が速く、すぐ前線へ' },
  ema: { name: '掃除の娘', cost: 110, cd: 3, hp: 620, atk: 10, range: 38, speed: 40, rate: 1.5, wu: .3, st: .1, rc: .4, kb: 4, w: 'shield', hat: 'none', s: 1.02, col: '#a83a2a', star: 1, rar: 'R', gacha: 1, tough: { '獣': .6 }, abil: '獣に打たれ強い壁' },
  ougi: { name: '大道芸の子', cost: 150, cd: 4.5, hp: 150, atk: 20, range: 170, speed: 50, rate: 1.6, wu: .4, st: .08, rc: .4, kb: 3, w: 'bow', hat: 'none', shot: 'wind', s: 1, col: '#c86a8a', star: 1, rar: 'R', gacha: 1, stop: { tr: '*', p: .2, t: 1 }, abil: '風でどの滲みも止める（20%）' },
  taka: { name: '鷹匠', cost: 200, cd: 5, hp: 160, atk: 46, range: 280, speed: 52, rate: 1.8, wu: .45, st: .07, rc: .45, kb: 3, w: 'bow', hat: 'none', shot: 'hawk', s: 1, col: '#2f3f66', star: 2, rar: 'SR', gacha: 1, vs: { '獣': 2 }, abil: '遠くから。獣にめっぽう強い' },
  onigawara: { name: '鬼瓦', cost: 240, cd: 8, hp: 1500, atk: 30, range: 44, speed: 30, rate: 1.7, wu: .34, st: .1, rc: .45, kb: 3, w: 'shield', hat: 'kabuto', s: 1.15, col: '#6a6a70', star: 2, rar: 'SR', gacha: 1, vs: { '硬': 1.6 }, tough: { '硬': .6 }, abil: 'とても硬い壁。硬い滲みに強い' },
  ryu: { name: '墨龍丸', cost: 520, cd: 16, hp: 900, atk: 150, range: 230, speed: 40, rate: 3, wu: .6, st: .1, rc: .6, kb: 3, w: 'brush', hat: 'none', shot: 'ink', area: 120, s: 1.12, col: '#1d1915', star: 3, rar: 'UR', gacha: 1, vs: { '濃': 1.8 }, abil: '遠くまで届く墨の範囲攻撃' },
  suzaku: { name: '朱雀姫', cost: 480, cd: 14, hp: 780, atk: 115, range: 200, speed: 46, rate: 2.4, wu: .5, st: .1, rc: .5, kb: 3, w: 'bow', hat: 'none', shot: 'fire', area: 90, s: 1.1, col: '#c8321a', star: 3, rar: 'UR', gacha: 1, vs: { '濃': 2.2, '獣': 1.5 }, abil: '炎の範囲攻撃・濃い滲みに超ダメージ' },
  fujin: { name: '風神描き', cost: 420, cd: 12, hp: 1000, atk: 60, range: 160, speed: 42, rate: 2, wu: .45, st: .1, rc: .5, kb: 3, w: 'bow', hat: 'none', shot: 'gust', area: 150, s: 1.1, col: '#4a7a5a', star: 3, rar: 'UR', gacha: 1, kbc: { tr: '*', p: .6 }, abil: '突風でまとめてふっとばす（60%）' },
  raijin: { name: '雷神描き', cost: 460, cd: 13, hp: 950, atk: 120, range: 150, speed: 42, rate: 2.4, wu: .5, st: .1, rc: .5, kb: 3, w: 'club', hat: 'none', shot: 'thunder', area: 110, s: 1.1, col: '#c8401a', star: 3, rar: 'UR', gacha: 1, stop: { tr: '*', p: .5, t: 1.5 }, abil: '雷で範囲をしびれさせる（50%）' },
  nijimi: { name: '滲み子', hp: 95, atk: 15, range: 40, speed: 64, rate: 1.1, wu: .3, st: .08, rc: .3, kb: 2, w: 'claw', s: .95, enemy: 1, bounty: 25, traits: [] },
  inu:   { name: '滲み犬', hp: 60, atk: 11, range: 30, speed: 115, rate: .9, wu: .18, st: .07, rc: .25, kb: 1, w: 'crawl', s: .8, enemy: 1, bounty: 15, traits: ['獣'] },
  kata:  { name: '固滲み', hp: 520, atk: 32, range: 46, speed: 34, rate: 1.7, wu: .45, st: .1, rc: .45, kb: 3, w: 'club', s: 1.25, enemy: 1, bounty: 80, traits: ['硬'] },
  oni:   { name: '大滲み', hp: 1050, atk: 85, range: 74, speed: 26, rate: 2.6, wu: .75, st: .1, rc: .7, kb: 5, w: 'club', s: 1.85, enemy: 1, area: 70, bounty: 200, traits: ['濃', '硬'] },
};
for (const k in DEFS) DEFS[k].s *= US;
const BASE_UNITS = ['kami', 'fude', 'tate', 'yari', 'yumi', 'byobu', 'daihitsu'];
const GACHA_UNITS = ['kaeru', 'ema', 'ougi', 'taka', 'onigawara', 'ryu', 'suzaku', 'fujin', 'raijin'];
const ROSTER = BASE_UNITS.concat(GACHA_UNITS);
const DECK = ROSTER.slice();

// ---------- state ----------
let G;
const DEFAULT_STAGE = { id: 'free', name: '試し描き', ebase: 2600, boss: 9, pace: 1 };
const BONUS = { baseHp: 0, inkCap: 0, inkStart: 0 };   // filled by app.js from upgrades
// team-wide bonuses (連携 combos + お宝 treasures) — filled by app.js before each battle
const BDEF = {};   // per-unit effective stats for this sortie (筆の道 milestones applied), filled by app.js
const PERK = { ink: 0, grind: 0, bounty: 0, startInk: 0, baseHp: 0, hp: 0, atk: 0, cd: 0, vs: 0, brace: false, cannonT: 0, cannonStop: false, refund: 0 };
const unitLv = k => { const u = window.Meta ? Meta.unit(k) : { lv: 1, form: 1 }; return { lv: u.lv, form: u.form || 1, evo: (u.form || 1) > 1, E: window.Meta ? Meta.lv(k) : 1 }; };
const lvMul = E => 1 + (E - 1) * .08;
function newGame(stage) {
  stage = stage || DEFAULT_STAGE;
  CANNON_T = CANNON_BASE * (1 - PERK.cannonT);
  const bhp = 1600 + BONUS.baseHp + PERK.baseHp;
  G = {
    t: 0, units: [], fx: [], stains: [], arrows: [], texts: [], stage,
    ink: 120 + BONUS.inkStart + PERK.startInk, grind: 1, hitstop: 0, shake: 0, over: null, started: false,
    bases: [
      { side: 0, x: 170, hp: bhp, max: bhp, hurt: 0 },
      { side: 1, x: WW - 170, hp: stage.ebase, max: stage.ebase, hurt: 0 },
    ],
    cds: Object.fromEntries(DECK.map(k => [k, 0])),
    spawnT: 2, wave: 0, alert: null, camX: 0, cannon: 0, sweep: null, bossShock: false, ura: null, uraKilled: false,
    stats: { kills: 0, lost: 0, leak: {}, killedBy: {}, wasted: 0, cannon: 0, deployed: {}, seen: {} }, fast: false,
  };
}
const inkRate = () => (16 + (G.grind - 1) * 9) * (1 + PERK.ink) * (G.stage.rule === 'flood' ? 2 : 1);
const inkCap = () => 400 + BONUS.inkCap + (G.grind - 1) * 300;
const grindCost = () => Math.round(G.grind * 120 * (1 - PERK.grind));

function spawn(key, side, evo) {
  const d = side ? DEFS[key] : (BDEF[key] || DEFS[key]);
  if (side && G.stats.seen) G.stats.seen[d.fk || key] = 1;
  const m = side ? (G.stage.emul || 1) : lvMul(unitLv(key).E);
  const u = {
    key, d, side, dir: side ? -1 : 1, evo: !!evo,
    x: side ? WW - 210 : 210, y: GROUND + rnd(-8, 10),
    hp: d.hp * m * (side ? 1 : 1 + PERK.hp), max: d.hp * m * (side ? 1 : 1 + PERK.hp),
    atk: d.atk * m * (side ? 1 : 1 + PERK.atk), form: side ? 0 : unitLv(key).form,
    state: 'walk', st: 0, phase: rnd(0, 6), cool: 0, freeze: 0,
    vx: 0, vy: 0, lift: 0, rot: 0, kbLeft: d.kb, alpha: 1, dead: false, hitDone: false, target: null,
    seed: Math.random() * 100, blink: rnd(1, 4),
  };
  u.kbStep = u.max / d.kb;
  u.nextKb = u.max - u.kbStep;
  G.units.push(u);
  return u;
}

// ---------- combat ----------
function frontOf(u) { return u.x + u.dir * 14 * u.d.s; }
function findTarget(u) {
  let best = null, bd = 1e9;
  for (const o of G.units) {
    if (o.side === u.side || o.dead || o.state === 'knock' || o.state === 'down' || o.state === 'die') continue;
    const dx = (o.x - u.x) * u.dir;
    if (dx < -10) continue;
    const gap = dx - 12 * o.d.s;
    if (gap <= u.d.range && gap < bd) { bd = gap; best = o; }
  }
  if (best) return best;
  const b = G.bases[1 - u.side];
  const dx = (b.x - u.x) * u.dir - 58;
  return dx <= u.d.range ? b : null;
}

const TRAIT_EYE = { '獣': '#e0a03a', '硬': '#9ab4c8', '濃': '#ff4a3a' };
function damage(target, amt, from) {
  if (target.side !== undefined && target.d) {
    const u = target;
    let note = null;
    if (from && from.d) {
      const tr = u.d.traits || [], ftr = from.d.traits || [];
      for (const t of tr) { const m = from.d.vs && from.d.vs[t]; if (m) { amt *= 1 + (m - 1) * (1 + PERK.vs); note = '効果大'; } }
      for (const t of ftr) { const m = u.d.tough && u.d.tough[t]; if (m) amt *= m; }
      const st = from.d.stop, kc = from.d.kbc;
      if (st && (st.tr === '*' || tr.includes(st.tr)) && Math.random() < st.p) { u.freeze = Math.max(u.freeze, st.t); u.stopped = st.t; note = '止めた'; }
      if (kc && (kc.tr === '*' || tr.includes(kc.tr)) && Math.random() < kc.p) note = 'ふっとばし';
    }
    if (note) G.texts.push({ x: u.x, y: u.y - 120 * u.d.s, v: note, t: 0, note: 1 });
    u.hp -= amt;
    u.freeze = Math.max(u.freeze, .07);
    u.flash = .12;
    splat(u.x - u.dir * 4, u.y - 40 * u.d.s, from ? from.dir : -u.dir, amt);
    text(u.x, u.y - 92 * u.d.s, Math.round(amt));
    if (u.hp <= 0) {
      u.hp = 0; knock(u, true);
      if (u.side === 0) { G.stats.lost++; if (from && from.key) G.stats.killedBy[from.key] = (G.stats.killedBy[from.key] || 0) + 1; if (u.key === 'kami' && PERK.refund) G.ink = Math.min(inkCap(), G.ink + PERK.refund); }
    }
    else if (note === 'ふっとばし' && u.state !== 'knock') knock(u, false);
    else if (u.hp <= u.nextKb) { u.nextKb -= u.kbStep; knock(u, false); }
  } else {
    const b = target;
    b.hp = Math.max(0, b.hp - amt);
    if (b.side === 0 && from && from.key) G.stats.leak[from.key] = (G.stats.leak[from.key] || 0) + amt;
    b.hurt = .25;
    G.shake = Math.max(G.shake, 5);
    splat(b.x + (b.side ? -40 : 40), GROUND - 70, b.side ? 1 : -1, amt * 1.5);
    text(b.x, GROUND - 170, Math.round(amt));
    if (b.hp <= 0 && !G.over) finish(b.side === 1);
  }
  if (amt >= 60) { G.hitstop = Math.max(G.hitstop, .09); G.shake = Math.max(G.shake, 9); }
}

function knock(u, dead) {
  u.state = 'knock'; u.st = 0; u.dead = dead;
  u.vx = -u.dir * (dead ? 230 : 190) / Math.sqrt(u.d.s);
  u.vy = -(dead ? 300 : 260) / Math.sqrt(u.d.s);
  u.lift = 0;
  G.hitstop = Math.max(G.hitstop, .06);
}

function strike(u) {
  const t = u.target;
  if (!t) return;
  if (u.d.heal) for (const o of G.units) if (o.side === u.side && !o.dead && o.hp > 0 && Math.abs(o.x - u.x) < 260) { const h = Math.min(o.max - o.hp, u.d.heal * lvMul(unitLv(u.key).E)); if (h > 1) { o.hp += h; G.texts.push({ x: o.x, y: o.y - 90 * o.d.s, v: '+' + Math.round(h), t: 0, heal: 1 }); } }
  if (u.d.w === 'bow' || u.d.shot) {
    const tx = t.d ? t.x : t.x - u.dir * 30, ty = t.d ? t.y - 44 * t.d.s : GROUND - 80;
    const sx = u.x + u.dir * 18, sy = u.y - 58 * u.d.s;
    const kind = u.d.shot || 'arrow', flat = kind !== 'arrow';
    const T = clamp(Math.abs(tx - sx) / (flat ? 900 : 620), .18, .7), g = flat ? 0 : 900;
    G.arrows.push({ x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy) / T - 0.5 * g * T, g, t: 0, T, target: t, dmg: u.atk, from: u, evo: u.evo, kind, area: u.d.area || 0, side: u.side });
    return;
  }
  slash(u);
  if (u.d.area) {
    for (const o of G.units) {
      if (o.side === u.side || o.dead || o.state === 'knock' || o.state === 'die') continue;
      const dx = (o.x - u.x) * u.dir;
      if (dx > -10 && dx < u.d.range + u.d.area) damage(o, u.atk, u);
    }
    const b = G.bases[1 - u.side];
    if ((b.x - u.x) * u.dir - 58 <= u.d.range) damage(b, u.atk, u);
    G.shake = Math.max(G.shake, 12);
    dust(u.x + u.dir * 60, u.y);
  } else {
    if (t.d && (t.dead || t.state === 'knock' || t.state === 'die')) return;
    damage(t, u.atk, u);
  }
}

// ---------- fx ----------
function splat(x, y, dir, amt) {
  const n = clamp(Math.round(amt / 5), 4, 18);
  for (let i = 0; i < n; i++) {
    G.fx.push({ k: 'drop', x, y, vx: dir * rnd(60, 320) + rnd(-60, 60), vy: rnd(-320, -60), r: rnd(1.5, 4.5), life: rnd(.5, 1) });
  }
  G.fx.push({ k: 'burst', x, y, dir, t: 0, life: .18, r: 14 + amt * .25 });
}
function slash(u) {
  const s = u.d.s;
  G.fx.push({ k: 'arc', x: u.x + u.dir * 20 * s, y: u.y - 46 * s, dir: u.dir, s, w: u.d.w, t: 0, life: .2, evo: u.evo });
}
function dust(x, y) {
  for (let i = 0; i < 10; i++) G.fx.push({ k: 'dust', x: x + rnd(-30, 30), y, vx: rnd(-80, 80), vy: rnd(-60, -10), r: rnd(6, 14), life: rnd(.4, .8) });
}
function text(x, y, v) { G.texts.push({ x: x + rnd(-6, 6), y, v, t: 0 }); }

// ---------- enemy script ----------
function enemyAI(dt) {
  if (!G.started || G.over) return;
  if (G.ura && !G.ura.spawned && G.t >= G.ura.at) {
    G.ura.spawned = true; const u = spawn(G.ura.key, 1); u.ura = true;
    G.alert = { txt: '裏の滲みが現れた！', t: 0 }; G.shake = 14;
  }
  G.spawnT -= dt;
  if (G.spawnT <= 0) {
    G.wave++;
    const heavy = G.wave % G.stage.boss === 0;
    if (heavy) {
      const hv = G.stage.heavy || 'oni';
      spawn(hv, 1);
      G.alert = { txt: `${DEFS[hv].name}、来たる`, t: 0 };
      if (!G.bossShock) { G.bossShock = true; shockwave(PERK.brace); }
      G.spawnT = 7;
    } else {
      const n = (G.wave > 16 ? 2 : 1) * (G.stage.rule === 'flood' ? 2 : 1);
      const mix = G.stage.mix || ['nijimi'];
      for (let i = 0; i < n; i++) setTimeout(() => G && !G.over && spawn(mix[Math.floor(Math.random() * mix.length)], 1), i * 420);
      G.spawnT = Math.max(3.6, 6 - G.wave * .08) / G.stage.pace;
    }
  }
}

function shockwave(braced) {
  G.shake = 16; G.hitstop = .12;
  G.fx.push({ k: 'shock', x: WW - 140, t: 0, life: .9 });
  if (braced) { G.texts.push({ x: G.camX + W / 2, y: GROUND - 200, v: '踏ん張った', t: 0, note: 1 }); return; }
  for (const u of G.units) if (u.side === 0 && !u.dead && u.state !== 'die') knock(u, false);
}
const CANNON_BASE = 28;
let CANNON_T = CANNON_BASE;
function fireCannon() {
  if (!G.started || G.over || G.cannon < CANNON_T || G.stage.rule === 'nobrush') return;
  G.cannon = 0; G.stats.cannon++;
  const w = window.Meta ? Meta.S.waza || 'ichi' : 'ichi';
  G.shake = 8;
  if (w === 'ame') {   // 墨の雨: hits every 滲み on the field at once, a bit softer
    for (const u of G.units) if (u.side === 1 && !u.dead) { damage(u, cannonDmg() * .7, null); for (let i = 0; i < 3; i++) G.fx.push({ k: 'dust', x: u.x + rnd(-20, 20), y: u.y - rnd(40, 120), vx: 0, vy: 300, r: rnd(4, 8), life: .4 }); }
    G.shake = 12; return;
  }
  G.sweep = { x: 120, hit: new Set(), w };
}
const cannonDmg = () => (60 + (window.Meta ? Meta.S.up.cannon || 0 : 0) * 25) * (1 + (PERK.cannonPow || 0)) * Math.max(1, (G.stage.emul || 1) * .6);
function updateSweep(dt) {
  const s = G.sweep;
  if (!s) return;
  s.x += 2600 * dt;
  G.stains.push({ x: s.x, y: GROUND + rnd(-4, 14), r: rnd(10, 22), a: .4 });
  for (const u of G.units) {
    if (u.side !== 1 || u.dead || s.hit.has(u) || u.x > s.x) continue;
    s.hit.add(u);
    damage(u, cannonDmg() * (s.w === 'shu' ? (u.d.area || u.d.s > 2 ? 2 : 1.3) : 1), null);
    if (!u.dead && u.state !== 'knock' && s.w !== 'uzu') knock(u, false);
    if (PERK.cannonStop || s.w === 'uzu') u.freeze = Math.max(u.freeze, s.w === 'uzu' ? 3 : 2);
  }
  if (s.x > WW) G.sweep = null;
}

// ---------- update ----------
function update(dt) {
  G.t += dt;
  updateCollapse(dt);
  if (G.hitstop > 0) { G.hitstop -= dt; updateFx(dt * .15); return; }
  if (G.started && !G.over) { if (G.ink >= inkCap() - .5) G.stats.wasted += dt; G.ink = Math.min(inkCap(), G.ink + inkRate() * dt); G.cannon = Math.min(CANNON_T, G.cannon + dt); }
  updateSweep(dt);
  for (const k in G.cds) G.cds[k] = Math.max(0, G.cds[k] - dt);
  enemyAI(dt);
  for (const b of G.bases) b.hurt = Math.max(0, b.hurt - dt);

  for (const u of G.units) {
    u.flash = Math.max(0, (u.flash || 0) - dt);
    u.blink -= dt; if (u.blink < -.12) u.blink = rnd(2, 5);
    if (u.freeze > 0) { u.freeze -= dt; continue; }
    u.st += dt;
    u.cool = Math.max(0, u.cool - dt);
    const d = u.d;
    switch (u.state) {
      case 'walk': {
        const t = findTarget(u);
        if (t) { u.target = t; u.state = 'ready'; u.st = 0; break; }
        u.x += u.dir * d.speed * WALK_K * (u.side && G.stage.rule === 'swift' ? 1.6 : 1) * dt;
        u.phase += dt * d.speed * WALK_K / (34 * d.s);
        break;
      }
      case 'ready': { // standing in range, waiting for cooldown
        const t = findTarget(u);
        if (!t) { u.state = 'walk'; u.st = 0; break; }
        u.target = t;
        if (u.cool <= 0) { u.state = 'atk'; u.st = 0; u.hitDone = false; }
        break;
      }
      case 'atk': {
        if (!u.hitDone && u.st >= d.wu) {
          u.hitDone = true;
          u.target = findTarget(u) || u.target;
          strike(u);
        }
        if (u.st >= d.wu + d.st + d.rc) { u.cool = Math.max(0, d.rate - (d.wu + d.st + d.rc)); u.state = 'ready'; u.st = 0; }
        break;
      }
      case 'knock': {
        u.x += u.vx * dt; u.lift += -u.vy * dt; u.vy += 900 * dt;
        u.rot = lerp(u.rot, -u.dir * (u.dead ? 1.2 : .9), dt * 6);
        if (u.lift <= 0 && u.vy > 0) {
          u.lift = 0;
          dust(u.x, u.y);
          if (u.dead) { u.state = 'die'; u.st = 0; dissolve(u); }
          else { u.state = 'down'; u.st = 0; u.vx *= .3; }
        }
        u.x = clamp(u.x, 190, WW - 190);
        break;
      }
      case 'down': {
        u.x += u.vx * dt; u.vx *= Math.pow(.02, dt);
        u.rot = lerp(u.rot, -u.dir * 1.45, dt * 10);
        if (u.st > .45) { u.state = 'rise'; u.st = 0; }
        break;
      }
      case 'rise': {
        u.rot = lerp(-u.dir * 1.45, 0, easeOut(clamp(u.st / .35, 0, 1)));
        if (u.st > .35) { u.rot = 0; u.state = 'walk'; u.st = 0; }
        break;
      }
      case 'die': {
        u.alpha = 1 - u.st / .7;
        u.rot = -u.dir * 1.5;
        break;
      }
    }
  }
  for (const u of G.units) if (u.state === 'die' && u.st >= .7 && u.side === 1 && !u.paid) { u.paid = true; G.stats.kills++; if (u.ura) { G.uraKilled = true; G.texts.push({ x: u.x, y: GROUND - 220, v: '裏の滲みを討った！', t: 0, note: 1 }); } G.ink = Math.min(inkCap(), G.ink + u.d.bounty * (1 + PERK.bounty)); }
  G.units = G.units.filter(u => !(u.state === 'die' && u.st >= .7));

  for (const a of G.arrows) {
    a.t += dt; a.x += a.vx * dt; a.y += a.vy * dt; a.vy += (a.g == null ? 900 : a.g) * dt;
    if (a.t >= a.T && !a.done) {
      a.done = true;
      const t = a.target;
      if (a.area) {   // splash: everything near the impact point
        for (const o of G.units) if (o.side !== a.side && !o.dead && o.state !== 'knock' && o.state !== 'die' && Math.abs(o.x - a.x) < a.area) damage(o, a.dmg, a.from);
        const b = G.bases[1 - a.side]; if (Math.abs(b.x - a.x) < a.area + 60) damage(b, a.dmg, a.from);
        G.fx.push({ k: 'boom', x: a.x, y: a.y, kind: a.kind, r: a.area, t: 0, life: .45 }); G.shake = Math.max(G.shake, 7);
      } else if (t.d ? !(t.dead || t.state === 'die' || t.state === 'knock') : true) damage(t, a.dmg, a.from);
      else G.stains.push({ x: a.x, y: GROUND + rnd(-4, 10), r: 3, a: .5 });
    }
  }
  G.arrows = G.arrows.filter(a => !a.done);
  updateFx(dt);
}

function dissolve(u) {
  for (let i = 0; i < 26; i++) {
    G.fx.push({ k: 'drop', x: u.x + rnd(-14, 14) * u.d.s, y: u.y - rnd(0, 70) * u.d.s, vx: rnd(-90, 90), vy: rnd(-260, -40), r: rnd(2, 5) * u.d.s, life: rnd(.6, 1.2) });
  }
  G.stains.push({ x: u.x, y: u.y + 4, r: 18 * u.d.s, a: .55 });
}

function updateFx(dt) {
  for (const f of G.fx) {
    f.t = (f.t || 0) + dt; f.life -= dt;
    if (f.k === 'drop') {
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 1100 * dt;
      if (f.y > GROUND + 10 && f.vy > 0) { f.life = 0; G.stains.push({ x: f.x, y: GROUND + rnd(-2, 12), r: f.r * 1.6, a: .35 }); }
    } else if (f.k === 'dust') { f.x += f.vx * dt; f.y += f.vy * dt; f.r += 18 * dt; }
  }
  G.fx = G.fx.filter(f => f.life > 0);
  for (const s of G.stains) s.a -= dt * .03;
  G.stains = G.stains.filter(s => s.a > 0).slice(-160);
  for (const t of G.texts) t.t += dt;
  G.texts = G.texts.filter(t => t.t < .9);
  if (G.alert) { G.alert.t += dt; if (G.alert.t > 2.2) G.alert = null; }
  G.shake = Math.max(0, G.shake - dt * 40);
}

// ---------- painted art ----------
const IMGS = {};
function img(name) {
  let im = IMGS[name];
  if (!im) { im = IMGS[name] = new Image(); im.src = `assets/img/${name}.webp`; }
  return im.complete && im.naturalWidth ? im : null;
}
['bg-b1', 'bg-b2', 'bg-b3', 'bg-b4', 'bg-b5', 'bg-b6', 'bg-b7', 'bg-b8', 'bg-b9', 'bg-g1', 'bg-g2', 'bg-g3', 'base-ally', 'base-enemy'].forEach(img);

// ---------- image cut-out rigs (AI-painted pieces, see tools/parts.py) ----------
const RIG_IMG = {};
const GRIP = { sword: [.13, .5], spear: [.42, .5], bow: [.5, .5], shield: [.5, .5], screen: [.5, .5], club: [.12, .5], brush: [.15, .5], claw: [.5, .5] };
function loadRigs() {
  if (typeof RIGS === 'undefined') return;
  for (const k in RIGS) {
    const r = RIG_IMG[k] = { parts: {}, n: 0, total: Object.keys(RIGS[k].parts).length };
    for (const [name, rec] of Object.entries(RIGS[k].parts)) {
      const im = new Image();
      im.onload = () => { r.n++; if (r.n === r.total) { r.ok = true; if (typeof drawCardIcons === 'function' && document.getElementById('cards').children.length) drawCardIcons(); } };
      im.src = rec.src;
      r.parts[name] = Object.assign({ im }, rec);
    }
    const P = r.parts;
    if (P.body) { r.quad = true; r.k = 70 / (P.legF.h * .9 + P.body.h * .6); continue; }
    const legH = (P.legF || P.leg).h * .95, neckHip = P.torso.hip[1] * P.torso.h, headH = P.head.h * P.head.py;
    r.k = 100 / (legH + neckHip + headH);
  }
}
const rigReady = k => RIG_IMG[k] && RIG_IMG[k].ok;
function piece(pt, x, y, rot, k, sy = 1) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.drawImage(pt.im, -pt.px * pt.w * k, -pt.py * pt.h * k * sy, pt.w * k, pt.h * k * sy);
  ctx.restore();
}
function drawQuad(u, p) {
  const r = RIG_IMG[u.key], P = r.parts, k = r.k;
  const B = P.body, bw = B.w * k, bh = B.h * k, legL = P.legF.h * k * .82;
  const run = u.state === 'walk' ? u.phase : 0, sw = s => Math.sin(run + s) * .55;
  const lunge = u.state === 'atk' ? (u.st < u.d.wu ? -easeInOut(u.st / u.d.wu) * 8 : Math.max(0, 1 - (u.st - u.d.wu) / (u.d.st + u.d.rc)) * 16) : 0;
  const tilt = u.state === 'atk' && u.st < u.d.wu ? -.12 : u.state === 'knock' ? -.5 : 0;
  const by = -legL - bh * .35 + Math.abs(Math.cos(run)) * -2;
  if (u.flash > 0) ctx.filter = `brightness(${1 + u.flash * 6})`;
  ctx.save(); ctx.translate(lunge, 0);
  const leg = (pt, x, a) => piece(pt, x, by + bh * .3, a, k);
  leg(P.legB2, -bw * .28, sw(Math.PI)); leg(P.legF2, bw * .22, sw(0));
  ctx.save(); ctx.translate(0, by); ctx.rotate(tilt);
  piece(P.tail, -bw * .5, -bh * .1, Math.sin(G.t * 6 + u.seed) * .15 - .2, k);
  ctx.drawImage(B.im, -bw / 2, -bh / 2, bw, bh);
  const H0 = P.qhead; ctx.save(); ctx.translate(bw * .42, -bh * .2); ctx.rotate((u.state === 'atk' ? .15 : 0));
  ctx.drawImage(H0.im, -H0.w * k * .25, -H0.h * k * .55, H0.w * k, H0.h * k); ctx.restore();
  ctx.restore();
  leg(P.legB, -bw * .32, sw(0)); leg(P.legF, bw * .18, sw(Math.PI));
  ctx.restore();
  ctx.filter = 'none';
}
const UPRIGHT = { shield: 1, screen: 1, bow: 1 };
function drawImgRig(u, p) {
  const r = RIG_IMG[u.key], P = r.parts, k = r.k, d = u.d;
  if (r.quad) return drawQuad(u, p);
  const legF = P.legF || P.leg, legB = P.legB || P.leg;
  const L = legF.h * (1 - legF.py) * k;
  const hip = [p.hx * .8, -L * .9 + p.hy];
  if (u.flash > 0) ctx.filter = `${d.tint || ''} brightness(${1 + u.flash * 6})`;
  else if (d.tint) { ctx.filter = d.tint; ctx.shadowColor = d.aura || 'rgba(160,60,255,.9)'; ctx.shadowBlur = 18; }
  else if (u.evo) { ctx.shadowColor = 'rgba(184,50,42,.9)'; ctx.shadowBlur = 10; }
  const T = P.torso, lean = p.lean * .8;
  const tp = (fx, fy) => { // point on the torso image -> unit space
    const dx = (fx - T.hip[0]) * T.w * k, dy = (fy - T.hip[1]) * T.h * k;
    const c = Math.cos(lean), s = Math.sin(lean);
    return [hip[0] + dx * c - dy * s, hip[1] + dx * s + dy * c];
  };
  const shF = tp(T.shF[0], T.shF[1]), shB = tp(T.shB[0], T.shB[1]), neck = tp(T.px, 0);
  if (P.armB) piece(P.armB, shB[0], shB[1], -p.ba1, k);
  piece(legB, hip[0] - 4 * k, hip[1], -p.b1, k, 1 - p.b2 * .12);
  piece(legF, hip[0] + 4 * k, hip[1], -p.f1, k, 1 - p.f2 * .12);
  if (P.sheath) piece(P.sheath, ...tp(.3, .62), lean - .35, k);
  ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(lean);
  ctx.drawImage(T.im, -T.hip[0] * T.w * k, -T.hip[1] * T.h * k, T.w * k, T.h * k); ctx.restore();
  piece(P.head, neck[0], neck[1] + 2 * k, lean * .5 + (u.state === 'knock' ? -.3 : 0), k);
  const aF = P.armF, aL = aF ? aF.h * (1 - aF.py) * k * .86 : 0;
  const hand = [shF[0] + Math.sin(p.fa1) * aL, shF[1] + Math.cos(p.fa1) * aL];
  if (P.weapon) {
    const g = (RIGS[u.key].grip) || GRIP[d.w] || [.5, .5], W0 = P.weapon;
    ctx.save(); ctx.translate(hand[0], hand[1]); ctx.rotate(UPRIGHT[d.w] ? lean * .6 + (d.w === 'bow' ? 0 : (p.fa1 - 1) * .25) : Math.atan2(Math.cos(p.w), Math.sin(p.w)));
    ctx.drawImage(W0.im, -g[0] * W0.w * k, -g[1] * W0.h * k, W0.w * k, W0.h * k); ctx.restore();
  }
  if (aF) piece(aF, shF[0], shF[1], -p.fa1, k);
  ctx.filter = 'none'; ctx.shadowBlur = 0;
}

// ---------- frame-by-frame sprites (AI-painted sheets, see tools/frames.py) ----------
// frames: 0 idle, 1-3 walk, 4 windup, 5 strike, 6 hurt, 7 down. Height in unit space:
const FRAME_H = { inu: 66 };
const FIMG = {};
function frameReady(k0) {
  const k = (DEFS[k0] && DEFS[k0].fk) || k0;
  if (typeof FRAMES === 'undefined' || !FRAMES[k]) return false;
  let r = FIMG[k];
  if (!r) {
    r = FIMG[k] = new Image(); r.src = FRAMES[k].src;
    r.onload = () => { if (typeof drawCardIcons === 'function' && document.getElementById('cards').children.length) drawCardIcons(); };
  }
  return r.complete && r.naturalWidth > 0;
}
const WALK_SEQ = [1, 2, 3, 2];
function frameOf(u) {
  const d = u.d;
  switch (u.state) {
    case 'walk': return WALK_SEQ[Math.floor(u.phase * 1.9) & 3];
    case 'atk': {
      const t = u.st;
      if (t < d.wu * .25) return 0;
      if (t < d.wu) return 4;
      if (t < d.wu + d.st + d.rc * .55) return 5;
      return 0;
    }
    case 'knock': return 6;
    case 'down': case 'die': return 7;
    case 'rise': return u.st < .2 ? 7 : 0;
    default: return 0;
  }
}
function drawFrames(u) {
  const fk = u.d.fk || u.key, F = FRAMES[fk], d = u.d, fi = frameOf(u), f = F.f[fi];
  const k = (FRAME_H[fk] || 100) / F.h;
  let lunge = 0, sy = 1;
  if (u.state === 'atk') {
    const t = u.st;
    if (t < d.wu) lunge = -easeInOut(t / d.wu) * 4;
    else lunge = Math.max(0, 1 - (t - d.wu) / (d.st + d.rc)) * 10;
  } else if (u.state === 'walk') {
    sy = 1 + Math.abs(Math.sin(u.phase * 1.9 * Math.PI / 2)) * .006;
  } else if (u.state === 'ready' || u.state === 'idle') {
    sy = 1 + Math.sin(G.t * 2.2 + u.seed) * .006; // breathing, barely visible
  }
  if (u.state === 'knock' && u.rot) { ctx.translate(0, -30); ctx.rotate(u.rot * u.dir * .3); ctx.translate(0, 30); }
  if (u.flash > 0) ctx.filter = `brightness(${1 + u.flash * 6})`;
  else if (u.form >= 3) { ctx.shadowColor = 'rgba(232,196,106,.95)'; ctx.shadowBlur = 12; }
  else if (u.evo) { ctx.shadowColor = 'rgba(184,50,42,.9)'; ctx.shadowBlur = 10; }
  ctx.translate(lunge, 0); ctx.scale(1, sy);
  ctx.drawImage(FIMG[fk], f[0], f[1], f[2], f[3], -f[4] * k, -f[5] * k, f[2] * k, f[3] * k);
  ctx.filter = 'none'; ctx.shadowBlur = 0;
}

// ---------- rig drawing ----------
function poseOf(u) {
  const P = POSES[u.d.w];
  const d = u.d;
  if (u.state === 'knock' || u.state === 'die') return mix(P.idle, KNOCK, clamp(u.st / .12, 0, 1));
  if (u.state === 'down') return DOWN;
  if (u.state === 'rise') return mix(DOWN, P.idle, easeInOut(clamp(u.st / .35, 0, 1)));
  if (u.state === 'atk') {
    const t = u.st;
    if (t < d.wu) return mix(P.idle, P.wind, easeInOut(t / d.wu));
    if (t < d.wu + d.st) return mix(P.wind, P.hit, easeOut((t - d.wu) / d.st));
    return mix(P.hit, P.idle, easeInOut(clamp((t - d.wu - d.st) / d.rc, 0, 1)));
  }
  const p = Object.assign({}, P.idle);
  if (u.state === 'walk') {
    const s = Math.sin(u.phase), c = Math.cos(u.phase);
    p.f1 = .05 + s * .55; p.b1 = .05 - s * .55;
    p.f2 = .1 + Math.max(0, -c) * .9; p.b2 = .1 + Math.max(0, c) * .9;
    p.hy = -Math.abs(c) * 1.6;            // pelvis rises over the planted leg, very small
    p.lean += d.enemy ? .1 : .08;
    p.fa1 += -s * .35; p.ba1 += s * .45;
    if (d.w === 'spear' || d.w === 'bow') p.fa1 = P.idle.fa1 - s * .12;
  } else {
    p.hy = Math.sin(G.t * 2.2 + u.seed) * .5; // breathing, barely visible
  }
  return p;
}

function limb(x, y, a1, a2, l1, l2, w1, w2, col) {
  const [kx, ky] = vec(a1, l1);
  const [fx, fy] = vec(a2, l2);
  ctx.strokeStyle = col;
  ctx.lineWidth = w1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + kx, y + ky); ctx.stroke();
  ctx.lineWidth = w2; ctx.beginPath(); ctx.moveTo(x + kx, y + ky); ctx.lineTo(x + kx + fx, y + ky + fy); ctx.stroke();
  return [x + kx, y + ky, x + kx + fx, y + ky + fy];
}

function drawUnit(u) {
  const p = poseOf(u);
  const d = u.d, s = d.s;
  const enemy = !!d.enemy;
  ctx.save();
  ctx.globalAlpha = u.alpha;
  // shadow
  ctx.fillStyle = 'rgba(40,30,20,.18)';
  ctx.beginPath(); ctx.ellipse(u.x, u.y + 2, 20 * s * (1 - Math.min(u.lift, 80) / 160), 4 * s, 0, 0, 7); ctx.fill();
  ctx.translate(u.x, u.y - u.lift);
  ctx.scale(u.dir * s, s);
  if (frameReady(u.d.fk || u.key)) { drawFrames(u); ctx.restore(); return; }
  if (u.rot) { ctx.translate(0, -8); ctx.rotate(u.rot * u.dir); ctx.translate(0, 8); }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (rigReady(u.key)) { drawImgRig(u, p); ctx.restore(); return; }

  const hipX = p.hx, hipY = -32 + p.hy;
  const tv = [Math.sin(p.lean), -Math.cos(p.lean)];
  const nx = hipX + tv[0] * 25, ny = hipY + tv[1] * 25;
  const sx = nx - tv[0] * 3, sy = ny - tv[1] * 3;
  const flash = u.flash > 0;
  const body = enemy ? INK : INK;
  const back = enemy ? '#2b2420' : INK2;
  const accent = u.evo ? SHU : enemy ? '#5a1d1a' : '#3d5568';

  // back limbs
  limb(sx - 1, sy + 1, p.ba1, p.ba1 + p.ba2, 12, 11, 5, 4.5, back);
  const bl = limb(hipX - 2, hipY, p.b1, p.b1 - p.b2, 16, 16, 7, 5.5, back);
  const fl = [hipX + 2, hipY, p.f1, p.f1 - p.f2];
  const flp = limb(fl[0], fl[1], fl[2], fl[3], 16, 16, 7, 5.5, body);
  // feet
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(flp[2] + 2.5, flp[3] - 1, 4.5, 2.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = back;
  ctx.beginPath(); ctx.ellipse(bl[2] + 2.5, bl[3] - 1, 4.5, 2.4, 0, 0, 7); ctx.fill();

  if (enemy) {
    // ink body: a torso blob with drips
    ctx.fillStyle = INK;
    ctx.beginPath();
    const wob = t => Math.sin(G.t * 3 + u.seed + t) * 1.2;
    ctx.moveTo(hipX - 9, hipY + 4);
    ctx.quadraticCurveTo(hipX - 13 + wob(1), (hipY + ny) / 2, nx - 8, ny + 2);
    ctx.quadraticCurveTo(nx, ny - 6, nx + 9, ny + 2);
    ctx.quadraticCurveTo(hipX + 14 + wob(2), (hipY + ny) / 2, hipX + 9, hipY + 4);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const dx = hipX - 6 + i * 6, len = 5 + ((Math.sin(G.t * 1.7 + i * 2 + u.seed) + 1) * 3);
      ctx.lineWidth = 2.2; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(dx, hipY + 2); ctx.lineTo(dx, hipY + 2 + len); ctx.stroke();
    }
  } else {
    // hakama (coloured ink wash) flares between the knees, paper kimono, sash
    const hk = ctx.createLinearGradient(0, hipY - 4, 0, hipY + 26);
    hk.addColorStop(0, d.col); hk.addColorStop(1, INK);
    ctx.fillStyle = hk; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hipX - 8, hipY - 2);
    ctx.lineTo(bl[0] - 5, bl[1] + 3);
    ctx.quadraticCurveTo((bl[0] + flp[0]) / 2, Math.max(bl[1], flp[1]) + 6, flp[0] + 6, flp[1] + 3);
    ctx.lineTo(hipX + 8, hipY - 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // hakama pleats
    ctx.strokeStyle = 'rgba(239,229,207,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hipX - 2, hipY + 2); ctx.lineTo(lerp(hipX, bl[0], .8), lerp(hipY, bl[1], .8) + 4);
    ctx.moveTo(hipX + 3, hipY + 2); ctx.lineTo(lerp(hipX, flp[0], .8), lerp(hipY, flp[1], .8) + 4); ctx.stroke();
    // kimono: ink outline then paper fill
    ctx.lineWidth = 18; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(nx, ny + 3); ctx.stroke();
    ctx.lineWidth = 13; ctx.strokeStyle = PAPER;
    ctx.beginPath(); ctx.moveTo(hipX, hipY - 1); ctx.lineTo(nx, ny + 3); ctx.stroke();
    // armour plate / pattern per unit
    ctx.fillStyle = d.col;
    if (d.w === 'shield' || d.w === 'spear') { ctx.beginPath(); ctx.roundRect(lerp(hipX, nx, .35) - 6, lerp(hipY, ny, .35) - 7, 12, 11, 2); ctx.fill(); }
    else { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(lerp(hipX, nx, .4 + i * .18) - 2, lerp(hipY, ny, .4 + i * .18), 1.6, 0, 7); ctx.fill(); } }
    // collar V
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(nx - 4, ny + 1); ctx.lineTo(lerp(nx, hipX, .45) + 1, lerp(ny, hipY, .45)); ctx.lineTo(nx + 5, ny + 1); ctx.stroke();
    if (u.evo) { ctx.strokeStyle = '#c9a548'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(nx - 6, ny + 3); ctx.lineTo(lerp(nx, hipX, .5), lerp(ny, hipY, .5) + 1); ctx.stroke(); }
    // sash
    ctx.strokeStyle = accent; ctx.lineWidth = 4;
    const bx = lerp(hipX, nx, .18), by = lerp(hipY, ny, .18);
    ctx.beginPath(); ctx.moveTo(bx - 8, by + 1); ctx.lineTo(bx + 8, by - 1); ctx.stroke();
    if (u.evo) { // evolved: flowing sash tail
      const sw = Math.sin(G.t * 6 + u.seed) * 3;
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - 7, by); ctx.quadraticCurveTo(bx - 16, by + 4 + sw, bx - 22, by + 10 + sw); ctx.stroke();
    }
    if (d.w === 'bow') { // quiver
      ctx.strokeStyle = INK2; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(nx - 8, ny - 4); ctx.lineTo(hipX - 7, hipY - 4); ctx.stroke();
    }
  }

  // head
  const hx = nx + tv[0] * 10, hy = ny + tv[1] * 10;
  if (enemy) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const r = 12 + Math.sin(a * 3 + u.seed) * 1.6 + Math.sin(G.t * 2.4 + a * 2 + u.seed) * .8;
      const px = hx + Math.cos(a) * r, py = hy + Math.sin(a) * r * .92;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.fill();
    if (d.w === 'club') { // horns
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(hx - 5, hy - 9); ctx.quadraticCurveTo(hx - 9, hy - 18, hx - 4, hy - 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hx + 6, hy - 9); ctx.quadraticCurveTo(hx + 12, hy - 17, hx + 9, hy - 22); ctx.stroke();
    }
    const open = u.blink > 0 ? 1 : .15;
    ctx.fillStyle = u.state === 'atk' ? '#ff6a4a' : (d.traits && d.traits.length ? TRAIT_EYE[d.traits[0]] : '#f3e2c0');
    ctx.beginPath(); ctx.ellipse(hx + 5, hy - 1, 2.6, 3 * open, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx - 2.5, hy - 1, 2, 2.6 * open, 0, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(hx, hy, 10.5, 11, p.lean * .5, 0, 7); ctx.fill(); ctx.stroke();
    // hair (back of head)
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(hx - 4, hy - 3, 7.5, 8.5, -.3, Math.PI * .55, Math.PI * 1.75); ctx.fill();
    // eye + brow: focused when attacking
    const focus = u.state === 'atk';
    const open = u.blink > 0 ? 1 : .12;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(hx + 5, hy + 0.5, 1.5, 2.2 * open, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(hx + 2.5, hy - (focus ? 3.2 : 4)); ctx.lineTo(hx + 8, hy - (focus ? 2 : 4.2)); ctx.stroke();
    if (u.state === 'knock' || u.state === 'down') { // pained: closed eye
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.ellipse(hx + 5, hy + .5, 2.2, 2.6, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx + 3, hy - 1); ctx.lineTo(hx + 7, hy + 1); ctx.lineTo(hx + 3, hy + 2.5); ctx.stroke();
    }
    hat(d.hat, hx, hy, accent, u);
  }

  // front arm + weapon
  let fa;
  if (enemy) fa = limb(sx + 1, sy + 1, p.fa1, p.fa1 + p.fa2, 12, 11, 5.5, 5, body);
  else {
    limb(sx + 1, sy + 1, p.fa1, p.fa1 + p.fa2, 12, 11, 9, 5, INK);
    const [ux, uy] = vec(p.fa1, 10);
    ctx.strokeStyle = PAPER; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(sx + 1, sy + 1); ctx.lineTo(sx + 1 + ux, sy + 1 + uy); ctx.stroke();
    fa = limb(sx + 1, sy + 1, p.fa1, p.fa1 + p.fa2, 12, 11, 0.01, 0.01, INK);
  }
  weapon(d.w, fa[2], fa[3], p, u, body);
  ctx.fillStyle = enemy ? INK : PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(fa[2], fa[3], 3, 0, 7); ctx.fill(); if (!enemy) ctx.stroke();

  if (flash) { // hit flash as a paper-white overlay on the silhouette area
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255,248,230,${u.flash * 4})`;
    ctx.fillRect(-40, -100, 80, 110);
  }
  ctx.restore();
}

function hat(kind, hx, hy, accent, u) {
  ctx.fillStyle = INK; ctx.strokeStyle = INK;
  if (kind === 'none') {
    ctx.beginPath(); ctx.arc(hx - 3, hy - 9, 3.5, 0, 7); ctx.fill(); // small topknot
  } else if (kind === 'bald') {
    ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(hx, hy - 1, 11, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy + 12, 8, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); // prayer beads hint
  } else if (kind === 'jingasa') {
    ctx.beginPath(); ctx.moveTo(hx - 15, hy - 5); ctx.quadraticCurveTo(hx, hy - 19, hx + 15, hy - 5); ctx.quadraticCurveTo(hx, hy - 9, hx - 15, hy - 5); ctx.fill();
    if (u.evo) { ctx.fillStyle = SHU; ctx.beginPath(); ctx.arc(hx, hy - 12, 2.2, 0, 7); ctx.fill(); }
  } else if (kind === 'band') {
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx - 10, hy - 5); ctx.lineTo(hx + 10, hy - 6); ctx.stroke();
    const sw = Math.sin(G.t * 7 + u.seed) * 2;
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - 10, hy - 5); ctx.quadraticCurveTo(hx - 16, hy - 3 + sw, hx - 21, hy + sw); ctx.stroke();
  } else if (kind === 'eboshi') {
    ctx.beginPath(); ctx.moveTo(hx - 8, hy - 7); ctx.quadraticCurveTo(hx - 9, hy - 24, hx - 2, hy - 27); ctx.lineTo(hx + 6, hy - 8); ctx.closePath(); ctx.fill();
  } else if (kind === 'kabuto') {
    ctx.beginPath(); ctx.arc(hx, hy - 3, 11.5, Math.PI, 0); ctx.fill();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx - 13, hy - 2); ctx.lineTo(hx + 13, hy - 2); ctx.stroke();
    ctx.strokeStyle = u.evo ? SHU : '#a08a4a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(hx + 1, hy - 12); ctx.quadraticCurveTo(hx - 6, hy - 22, hx - 9, hy - 19); ctx.moveTo(hx + 1, hy - 12); ctx.quadraticCurveTo(hx + 9, hy - 22, hx + 12, hy - 18); ctx.stroke();
  }
}

function weapon(kind, x, y, p, u, col) {
  ctx.strokeStyle = col; ctx.fillStyle = col;
  const evo = u.evo;
  if (kind === 'sword') {
    const [dx, dy] = vec(p.w, 32);
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - dx * .22, y - dy * .22); ctx.lineTo(x, y); ctx.stroke();
    ctx.lineWidth = 2.4; ctx.strokeStyle = evo ? SHU : INK;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dx * .6 + dy * .06, y + dy * .6 - dx * .06, x + dx, y + dy); ctx.stroke();
  } else if (kind === 'spear') {
    const [dx, dy] = vec(p.w, 1);
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x - dx * 34, y - dy * 34); ctx.lineTo(x + dx * 46, y + dy * 46); ctx.stroke();
    ctx.fillStyle = evo ? SHU : INK;
    ctx.beginPath(); ctx.moveTo(x + dx * 58, y + dy * 58); ctx.lineTo(x + dx * 44 - dy * 3.5, y + dy * 44 + dx * 3.5); ctx.lineTo(x + dx * 44 + dy * 3.5, y + dy * 44 - dx * 3.5); ctx.fill();
  } else if (kind === 'bow') {
    const drawn = u.state === 'atk' && u.st < u.d.wu ? easeIn(u.st / u.d.wu) : 0;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x - 3, y - 28); ctx.quadraticCurveTo(x + 10, y, x - 3, y + 28); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = INK2;
    ctx.beginPath(); ctx.moveTo(x - 3, y - 28); ctx.lineTo(x - 3 - drawn * 18, y); ctx.lineTo(x - 3, y + 28); ctx.stroke();
    if (drawn > 0) { ctx.lineWidth = 1.6; ctx.strokeStyle = evo ? SHU : INK; ctx.beginPath(); ctx.moveTo(x - 3 - drawn * 18, y); ctx.lineTo(x + 16, y); ctx.stroke(); }
  } else if (kind === 'shield') {
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.roundRect(x - 2, y - 22, 9, 40, 2); ctx.fill();
    ctx.fillStyle = evo ? SHU : PAPER;
    ctx.beginPath(); ctx.arc(x + 2.5, y - 2, 3, 0, 7); ctx.fill();
  } else if (kind === 'screen') {
    const sw = 13;
    for (let i = 0; i < 3; i++) {
      const x0 = x - 4 + i * sw * .8, sk = i % 2 ? 4 : -4;
      ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y - 40 + sk); ctx.lineTo(x0 + sw * .8, y - 40 - sk); ctx.lineTo(x0 + sw * .8, y + 22 - sk); ctx.lineTo(x0, y + 22 + sk); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = evo ? '#c9a548' : INK2; ctx.lineWidth = 2; // painted pine
    ctx.beginPath(); ctx.moveTo(x + 2, y + 10); ctx.quadraticCurveTo(x + 14, y - 6, x + 26, y - 24); ctx.stroke();
    ctx.fillStyle = evo ? '#c9a548' : INK2; ctx.beginPath(); ctx.ellipse(x + 20, y - 18, 7, 3, -.4, 0, 7); ctx.ellipse(x + 10, y - 4, 6, 2.6, -.3, 0, 7); ctx.fill();
  } else if (kind === 'brush') {
    const [dx, dy] = vec(p.w, 1);
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - dx * 10, y - dy * 10); ctx.lineTo(x + dx * 40, y + dy * 40); ctx.stroke();
    ctx.fillStyle = evo ? SHU : INK;
    ctx.beginPath(); ctx.ellipse(x + dx * 50, y + dy * 50, 6, 13, -p.w + Math.PI, 0, 7); ctx.fill();
  } else if (kind === 'club') {
    const [dx, dy] = vec(p.w, 1);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - dx * 6, y - dy * 6); ctx.lineTo(x + dx * 34, y + dy * 34); ctx.stroke();
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x + dx * 20, y + dy * 20); ctx.lineTo(x + dx * 40, y + dy * 40); ctx.stroke();
  } else if (kind === 'claw') {
    ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + i * 3 + 2); ctx.stroke(); }
  }
}

// ---------- scene ----------
let paper = null, hills = null;
function makeBackdrop() {
  paper = document.createElement('canvas'); paper.width = W; paper.height = H;
  const p = paper.getContext('2d');
  const g = p.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f2e9d4'); g.addColorStop(1, '#e6d8ba');
  p.fillStyle = g; p.fillRect(0, 0, W, H);
  const img = p.getImageData(0, 0, W, H), a = img.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - .5) * 10; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  p.putImageData(img, 0, 0);
  for (let i = 0; i < 260; i++) { // paper fibres
    p.strokeStyle = `rgba(120,95,60,${rnd(.03, .07)})`; p.lineWidth = rnd(.5, 1.2);
    const x = rnd(0, W), y = rnd(0, H), a2 = rnd(0, 6.28), l = rnd(6, 24);
    p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + rnd(-6, 6), y + rnd(-6, 6), x + Math.cos(a2) * l, y + Math.sin(a2) * l); p.stroke();
  }
  const HW = Math.ceil(W + (WW - W) * .35) + 4;
  hills = document.createElement('canvas'); hills.width = HW; hills.height = H;
  const h = hills.getContext('2d');
  const ridge = (base, amp, col, blur, seed) => {
    h.filter = `blur(${blur}px)`; h.fillStyle = col; h.beginPath(); h.moveTo(0, H);
    for (let x = 0; x <= HW; x += 8) {
      const y = base - amp * (.55 * Math.sin(x * .004 + seed) + .3 * Math.sin(x * .011 + seed * 2) + .15 * Math.sin(x * .029 + seed * 3));
      h.lineTo(x, y);
    }
    h.lineTo(HW, H); h.fill();
  };
  ridge(330, 110, 'rgba(60,52,44,.16)', 6, 1.3);
  ridge(400, 80, 'rgba(50,42,36,.24)', 3, 4.1);
  ridge(470, 50, 'rgba(40,34,30,.34)', 1.5, 7.7);
  h.filter = 'none';
  // mist band
  const m = h.createLinearGradient(0, 440, 0, 520);
  m.addColorStop(0, 'rgba(240,232,212,0)'); m.addColorStop(.6, 'rgba(240,232,212,.85)'); m.addColorStop(1, 'rgba(240,232,212,.4)');
  h.fillStyle = m; h.fillRect(0, 440, HW, 80);
  // sun seal
  h.fillStyle = 'rgba(184,50,42,.75)'; h.beginPath(); h.arc(W * .72, 170, 44, 0, 7); h.fill();
}

const GTEX = {};
function groundTex(key, im) {
  if (GTEX[key]) return GTEX[key];
  const c = document.createElement('canvas'), w = 1200, h = H - GROUND + 44; c.width = w; c.height = h;
  const x = c.getContext('2d'), nw = im.naturalWidth, nh = im.naturalHeight;
  x.drawImage(im, 0, nh * .84, nw, nh * .16, 0, 0, w, h);
  x.globalCompositeOperation = 'destination-in';
  const g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return GTEX[key] = c;
}
function drawScene() {
  const bgi = img((G.stage && G.stage.bg) || 'bg-b1');
  if (bgi) {
    const PW = W + (WW - W) * .35, ph = PW * bgi.naturalHeight / bgi.naturalWidth;
    ctx.drawImage(bgi, -G.camX * .35, GROUND - 40 - ph * .72, PW, ph);
    ctx.translate(-Math.round(G.camX), 0);
    // one shared ground band (made from the picture's own foreground) so every stage has a floor under the feet
    const gt = groundTex(G.stage.bg || 'bg-b1', bgi);
    ctx.drawImage(gt, 0, GROUND - 44, WW, H - GROUND + 44);
    const g = ctx.createLinearGradient(0, GROUND - 30, 0, H);
    g.addColorStop(0, 'rgba(40,30,20,0)'); g.addColorStop(.35, 'rgba(40,30,20,.18)'); g.addColorStop(1, 'rgba(20,15,10,.55)');
    ctx.fillStyle = g; ctx.fillRect(0, GROUND - 30, WW, H);
    for (const s of G.stains) { ctx.fillStyle = `rgba(20,16,13,${s.a})`; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * .35, 0, 0, 7); ctx.fill(); }
    return;
  }
  ctx.drawImage(paper, 0, 0);
  const drift = (G.t * 4) % W;
  ctx.drawImage(hills, -G.camX * .35, 0);
  // drifting mist strokes
  ctx.strokeStyle = 'rgba(240,232,212,.6)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x = ((i * 380 + drift) % (W + 300)) - 150, y = 250 + i * 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 60, y - 8, x + 160, y); ctx.stroke();
  }
  ctx.translate(-Math.round(G.camX), 0);
  // ground: a dry-brush stroke and wash
  const g = ctx.createLinearGradient(0, GROUND - 10, 0, H);
  g.addColorStop(0, 'rgba(70,58,46,.22)'); g.addColorStop(.15, 'rgba(70,58,46,.08)'); g.addColorStop(1, 'rgba(70,58,46,.16)');
  ctx.fillStyle = g; ctx.fillRect(0, GROUND - 10, WW, H);
  ctx.strokeStyle = 'rgba(30,25,20,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, GROUND + 14);
  for (let x = 0; x <= WW; x += 40) ctx.lineTo(x, GROUND + 14 + Math.sin(x * .05) * 1.5);
  ctx.stroke();
  for (const s of G.stains) {
    ctx.fillStyle = `rgba(29,25,21,${s.a})`;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * .35, 0, 0, 7); ctx.fill();
  }
}

function drawBase(b) {
  const sh = b.hurt > 0 ? Math.sin(G.t * 90) * 3 * b.hurt * 4 : 0;
  const x = b.x + sh, y = GROUND + 6;
  const dmg = 1 - b.hp / b.max;
  const bi = img(b.side ? 'base-enemy' : 'base-ally');
  if (bi) {
    const bh = b.side ? 330 : 380, bw = bh * bi.naturalWidth / bi.naturalHeight;
    ctx.save();
    ctx.fillStyle = 'rgba(20,15,10,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, bw * .5, 12, 0, 0, 7); ctx.fill();
    if (b.hurt > 0) ctx.filter = `brightness(${1 + b.hurt * 3})`;
    const cl = G.collapse && G.collapse.side === b.side ? Math.min(1, Math.max(0, G.collapse.t - .4) / 3) : 0;
    if (cl) {
      ctx.beginPath(); ctx.rect(x - bw, y - bh - 200, bw * 2, bh + 210); ctx.clip();   // sink into the ground
      ctx.translate(x, y); ctx.rotate((b.side ? 1 : -1) * cl * cl * .22); ctx.translate(-x, -y + cl * cl * bh * .85);
      ctx.filter = `brightness(${1 - cl * .45}) grayscale(${cl * .6})`;
    }
    ctx.drawImage(bi, x - bw / 2, y - bh + 8, bw, bh);
    ctx.filter = 'none';
    if (dmg > .02) { // smoke from damage
      for (let i = 0; i < Math.ceil(dmg * 6); i++) {
        const k = (G.t * .5 + i * .37) % 1;
        ctx.fillStyle = `rgba(30,25,20,${.35 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(x - bw * .2 + i * 14 + Math.sin(G.t + i) * 8, y - bh * .6 - k * 120, 10 + k * 26, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
    const bw2 = 150, bx = b.x - bw2 / 2, by = y - bh - 14;
    ctx.fillStyle = 'rgba(20,15,10,.7)'; ctx.beginPath(); ctx.roundRect(bx - 3, by - 3, bw2 + 6, 13, 6); ctx.fill();
    ctx.fillStyle = b.side ? '#6b4ad0' : '#d8a23a'; ctx.beginPath(); ctx.roundRect(bx, by, bw2 * b.hp / b.max, 7, 4); ctx.fill();
    ctx.font = 'bold 14px serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,15,10,.85)';
    ctx.strokeText(`${Math.ceil(b.hp)} / ${b.max}`, b.x, by - 6); ctx.fillStyle = '#f6ecd4'; ctx.fillText(`${Math.ceil(b.hp)} / ${b.max}`, b.x, by - 6);
    return;
  }
  ctx.save(); ctx.translate(x, y);
  if (b.side === 0) {
    // 硯楼: an inkstone tower with a banner
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.roundRect(-46, -28, 92, 28, 6); ctx.fill();
    ctx.fillStyle = '#2f2823'; ctx.beginPath(); ctx.ellipse(10, -22, 24, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(-30, -150, 8, 122); ctx.fillRect(22, -150, 8, 122);
    ctx.beginPath(); ctx.moveTo(-48, -150); ctx.quadraticCurveTo(0, -176, 48, -150); ctx.lineTo(40, -142); ctx.lineTo(-40, -142); ctx.fill();
    ctx.fillStyle = PAPER; ctx.fillRect(-18, -132, 36, 62);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-18, -132, 36, 62);
    ctx.fillStyle = INK; ctx.font = 'bold 22px serif'; ctx.textAlign = 'center';
    ctx.fillText('守', 0, -108); ctx.fillText('墨', 0, -80);
    const wave = Math.sin(G.t * 2) * 4;
    ctx.fillStyle = SHU; ctx.beginPath(); ctx.moveTo(26, -200); ctx.lineTo(62 + wave, -192); ctx.lineTo(26, -180); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(26, -205); ctx.lineTo(26, -150); ctx.stroke();
  } else {
    // 滲み壺: a cracked ink jar leaking shadow
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-64, -80, -26, -132); ctx.lineTo(-20, -150); ctx.lineTo(20, -150); ctx.lineTo(26, -132);
    ctx.quadraticCurveTo(64, -80, 40, 0); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = Math.sin(G.t * 1.3 + i * 1.7);
      ctx.fillStyle = `rgba(29,25,21,${.25 + .1 * a})`;
      ctx.beginPath(); ctx.arc(-10 + i * 6 + a * 8, -165 - i * 16 - (G.t * 20 + i * 30) % 50, 8 + i * 2, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ff6a4a'; ctx.beginPath(); ctx.ellipse(-8, -70, 4, 6, 0, 0, 7); ctx.ellipse(12, -70, 4, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = PAPER; ctx.lineWidth = 2;
    if (dmg > .3) { ctx.beginPath(); ctx.moveTo(-20, -120); ctx.lineTo(-8, -96); ctx.lineTo(-18, -80); ctx.stroke(); }
    if (dmg > .6) { ctx.beginPath(); ctx.moveTo(24, -40); ctx.lineTo(10, -24); ctx.lineTo(18, -6); ctx.stroke(); }
  }
  ctx.restore();
  // hp bar (brush)
  const bw = 120, bx = b.x - bw / 2, by = GROUND - 230;
  ctx.fillStyle = 'rgba(29,25,21,.25)'; ctx.fillRect(bx, by, bw, 7);
  ctx.fillStyle = b.side ? INK : SHU; ctx.fillRect(bx, by, bw * b.hp / b.max, 7);
  ctx.fillStyle = INK; ctx.font = '13px serif'; ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(b.hp)} / ${b.max}`, b.x, by - 6);
}

function drawFx() {
  for (const a of G.arrows) {
    if (a.kind && a.kind !== 'arrow') { drawShot(a); continue; }
    const ang = Math.atan2(a.vy, a.vx);
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
    ctx.strokeStyle = a.evo ? SHU : INK; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(4, 0); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(1, -2.5); ctx.lineTo(1, 2.5); ctx.fill();
    ctx.restore();
  }
  for (const f of G.fx) {
    if (f.k === 'drop') { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
    else if (f.k === 'dust') { ctx.fillStyle = `rgba(120,100,80,${f.life * .35})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
    else if (f.k === 'burst') {
      const k = f.t / .18;
      ctx.strokeStyle = `rgba(29,25,21,${1 - k})`; ctx.lineWidth = 3 * (1 - k) + 1;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28 + f.x;
        const r1 = f.r * (.3 + k * .6), r2 = f.r * (.6 + k);
        ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); ctx.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); ctx.stroke();
      }
    } else if (f.k === 'boom') {
      const k = clamp(f.t / .45, 0, 1), col = { ink: '29,25,21', fire: '230,90,30', wind: '150,220,180', gust: '150,220,180', thunder: '255,220,70' }[f.kind] || '29,25,21';
      ctx.fillStyle = `rgba(${col},${.45 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(f.x, GROUND - 10, f.r * (.4 + k * .8), 26 + k * 20, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(${col},${.9 * (1 - k)})`; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(f.x, GROUND - 10, f.r * (.5 + k), 30 + k * 26, 0, 0, 7); ctx.stroke();
      if (f.kind === 'thunder' && k < .4) { ctx.strokeStyle = 'rgba(255,240,150,.95)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(f.x, GROUND - 420); for (let i = 1; i <= 6; i++) ctx.lineTo(f.x + (i % 2 ? 18 : -18), GROUND - 420 + i * 68); ctx.stroke(); }
    } else if (f.k === 'shock') {
      const k = f.t / f.life;
      ctx.strokeStyle = `rgba(29,25,21,${.6 * (1 - k)})`; ctx.lineWidth = 30 * (1 - k) + 2;
      ctx.beginPath(); ctx.ellipse(f.x, GROUND, 100 + k * 1800, 40 + k * 120, 0, Math.PI, 0); ctx.stroke();
    } else if (f.k === 'arc') {
      const k = f.t / f.life;
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(f.dir * f.s, f.s);
      ctx.strokeStyle = f.evo ? `rgba(184,50,42,${1 - k})` : `rgba(29,25,21,${.85 * (1 - k)})`;
      ctx.lineCap = 'round';
      if (f.w === 'spear' || f.w === 'shield') {
        ctx.lineWidth = 5 * (1 - k) + 1;
        ctx.beginPath(); ctx.moveTo(10 + k * 30, -4); ctx.lineTo(60 + k * 30, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14 + k * 30, 6); ctx.lineTo(48 + k * 30, 8); ctx.stroke();
      } else {
        ctx.lineWidth = 9 * (1 - k) + 1;
        ctx.beginPath(); ctx.arc(0, 0, 34 + k * 8, -1.9, .9 - (1 - easeOut(k)) * 1.2); ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.textAlign = 'center';
  for (const t of G.texts) {
    const k = t.t / .9;
    ctx.globalAlpha = 1 - Math.max(0, k - .6) / .4;
    ctx.font = t.note ? 'bold 15px serif' : `bold ${t.v >= 60 ? 26 : 18}px serif`;
    const y = t.y - easeOut(Math.min(1, k * 2)) * 22;
    ctx.lineWidth = 4; ctx.strokeStyle = PAPER; ctx.strokeText(t.v, t.x, y);
    ctx.fillStyle = t.note ? '#2f5d8a' : t.v >= 60 ? SHU : INK; ctx.fillText(t.v, t.x, y);
    ctx.globalAlpha = 1;
  }
}
function drawHUD() {
  if (G.collapse) {
    const c = G.collapse, a = Math.min(1, c.t / .5), win = c.side === 1;
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,8,6,.45)'; ctx.fillRect(0, 150, W, 150);
    ctx.font = '900 84px "Hiragino Mincho ProN", "Noto Serif CJK JP", serif'; ctx.lineWidth = 10; ctx.strokeStyle = '#120d0a';
    const t = win ? '敵陣、崩落' : '硯楼、陥落';
    ctx.strokeText(t, W / 2, 255); ctx.fillStyle = win ? '#ffe39a' : '#d8c8b8'; ctx.fillText(t, W / 2, 255);
    if (c.canTap) { ctx.globalAlpha = .6 + .4 * Math.sin(G.t * 5); ctx.font = 'bold 22px sans-serif'; ctx.fillStyle = '#fff4dc'; ctx.fillText('― タップでつづける ―', W / 2, 290); }
    ctx.restore();
  }
  // minimap of the battlefield
  const mx = W / 2 - 220, my = 14, mw = 440;
  ctx.fillStyle = 'rgba(29,25,21,.55)'; ctx.fillRect(mx, my, mw, 12);
  ctx.strokeStyle = PAPER; ctx.lineWidth = 1.5; ctx.strokeRect(mx + G.camX / WW * mw, my - 2, W / WW * mw, 16);
  for (const u of G.units) { ctx.fillStyle = u.side ? INK : PAPER; ctx.fillRect(mx + u.x / WW * mw - 1, my + 3, 2.5, 6); }
  ctx.fillStyle = SHU; ctx.fillRect(mx - 3, my, 4, 12); ctx.fillStyle = INK; ctx.fillRect(mx + mw - 1, my, 4, 12);
  if (G.alert) {
    const a = G.alert, k = a.t;
    const al = Math.min(1, k * 4) * Math.min(1, (2.2 - k) * 3);
    ctx.globalAlpha = al;
    ctx.fillStyle = 'rgba(29,25,21,.85)'; ctx.fillRect(0, 120, W, 54);
    ctx.fillStyle = PAPER; ctx.font = 'bold 30px serif'; ctx.fillText(a.txt, W / 2 + (1 - Math.min(1, k * 3)) * 80, 158);
    ctx.globalAlpha = 1;
  }
}

function render() {
  ctx.save();
  if (G.shake > 0) ctx.translate(rnd(-1, 1) * G.shake * .5, rnd(-1, 1) * G.shake * .5);
  drawScene();
  for (const b of G.bases) drawBase(b);
  const list = G.units.slice().sort((a, b) => a.y - b.y);
  for (const u of list) drawUnit(u);
  drawFx();
  ctx.restore();
  drawHUD();
}

// ---------- UI ----------
const cardEls = {};
function buildCards() {
  const wrap = document.getElementById('cards');
  for (let i = DECK.length; i < 10; i++) wrap.insertAdjacentHTML('beforeend', '<div class="card empty"></div>');
  for (const k of DECK.slice().reverse()) {
    const d = BDEF[k] || DEFS[k];
    const b = document.createElement('button');
    b.className = 'card';
    b.innerHTML = `<canvas width="168" height="124"></canvas><div class="n">${window.Meta ? Meta.name(k) : d.name}</div><div class="c">${d.cost}</div><div class="cd"></div>`; b.title = d.name;
    b.onclick = () => deploy(k);
    wrap.prepend(b);
    cardEls[k] = b;
  }
  drawCardIcons();
}
function drawCardIcons() {
  for (const k of DECK) {
    const evo = unitLv(k).evo, fm = unitLv(k).form, f3 = fm >= 3, pk = 'p-' + k + (fm >= 2 ? fm : '');
    const c = cardEls[k].querySelector('canvas'), cx = c.getContext('2d');
    cx.clearRect(0, 0, c.width, c.height);
    const por = img(pk);
    if (por) { cx.drawImage(por, 0, -20, 168, 168); if (evo) { cx.strokeStyle = f3 ? '#e8c46a' : SHU; cx.lineWidth = 8; cx.strokeRect(0, 0, 168, 124); } continue; }
    IMGS[pk].onload = drawCardIcons;
    const fake = { d: DEFS[k], dir: 1, x: 84, y: 150, lift: 0, rot: 0, alpha: 1, state: 'ready', st: 0, seed: 1, blink: 1, evo, flash: 0, phase: 0 };
    withCtx(cx, () => { cx.save(); cx.translate(84, 0); cx.scale(1.9, 1.9); cx.translate(-84, -80); drawUnit(fake); cx.restore(); });
  }
}
function withCtx(c, fn) { const keep = ctxRef.c; ctxRef.c = c; try { fn(); } finally { ctxRef.c = keep; } }
const ctxRef = { c: ctx };

function deploy(k) {
  const d = BDEF[k] || DEFS[k];
  if (!G.started || G.over || G.ink < d.cost || G.cds[k] > 0) return;
  G.ink -= d.cost; G.cds[k] = d.cd * (1 - PERK.cd); G.stats.deployed[k] = (G.stats.deployed[k] || 0) + 1;
  spawn(k, 0, unitLv(k).evo);
}

function syncUI() {
  document.getElementById('spd').classList.toggle('hide', !G.fast);
  document.getElementById('inkv').textContent = `${Math.floor(G.ink)} / ${inkCap()}`;
  const gb = document.getElementById('grind');
  // only touch the DOM when the label changes — rebuilding it every frame swallowed taps
  const gh = G.grind >= 6 ? '<b>Lv MAX</b><small>墨をする</small>' : `<b>Lv ${G.grind}</b><small>墨をする</small><small class="gc">墨 ${grindCost()}</small>`;
  if (gb._h !== gh) { gb._h = gh; gb.innerHTML = gh; }
  gb.style.setProperty('--p', (G.grind >= 6 ? 100 : Math.min(100, G.ink / grindCost() * 100)).toFixed(1) + '%');
  const cn = document.getElementById('cannon'), ready = G.cannon >= CANNON_T;
  cn.classList.toggle('ready', ready);
  cn.style.setProperty('--p', (G.cannon / CANNON_T * 100).toFixed(1) + '%');
  document.getElementById('stname').textContent = G.stage.name;
  gb.classList.toggle('off', G.grind >= 6 || G.ink < grindCost());
  for (const k of DECK) {
    const d = DEFS[k], el = cardEls[k];
    el.classList.toggle('off', G.ink < d.cost || G.cds[k] > 0);
    el.querySelector('.cd').style.setProperty('--cd', `${(1 - G.cds[k] / (d.cd * (1 - PERK.cd))) * 100}%`);
  }
}

// ---------- story ----------
const STORY = {
  intro: { t: '第一帖　にじむ村', s: '墨守絵巻　動き試作',
    b: '描かれたものだけが息をする、絵巻の国。\nある晩、大きな墨壺が割れ、形をもたない〈滲み〉が頁を喰いはじめた。\n村に残ったのは、見習い絵師のコマと、師匠の古い筆だけ。\n「描けば、守れる。」\nコマは筆をとった。', go: '筆をとる' },
  win: { t: '頁がひとつ、色を取り戻した', s: '第一帖　了',
    b: '割れた壺の底に、細い筆の跡が残っていた。\n滲みは勝手に生まれたのではない。\n――誰かが、描いている。', go: 'もう一度' },
  lose: { t: '頁が滲みに沈んだ', s: '第一帖',
    b: '硯楼の灯が消えた。\nけれど、筆はまだ折れていない。\n墨をすり直して、もう一度。', go: 'もう一度' },
};
function showStory(kind) {
  const s = STORY[kind];
  document.getElementById('st-t').textContent = s.t;
  document.getElementById('st-s').textContent = s.s;
  document.getElementById('st-b').textContent = s.b;
  document.getElementById('st-go').textContent = s.go;
  document.getElementById('story').classList.remove('hide');
}
// the losing base crumbles (camera goes to it); tap or wait a few seconds for the result
function finish(win) {
  if (G.collapse) return;
  G.over = win ? 'win' : 'lose';
  G.collapse = { side: win ? 1 : 0, t: 0, done: false };
  G.shake = 18; G.hitstop = .25;
  const go = () => { if (G.collapse.done) return; G.collapse.done = true; window.Meta ? Meta.onBattleEnd(win) : showStory(G.over); };
  G.collapse.go = go;
  setTimeout(() => { G.collapse.canTap = true; }, 1200);
  setTimeout(go, win ? 6500 : 5000);
}
function updateCollapse(dt) {
  const c = G.collapse; if (!c) return;
  c.t += dt;
  const b = G.bases[c.side];
  G.camX += (clamp(b.x - W / 2, 0, WW - W) - G.camX) * Math.min(1, dt * 3);
  if (c.t < 3.4 && Math.random() < dt * 30) {
    G.fx.push({ k: 'dust', x: b.x + rnd(-110, 110), y: GROUND - rnd(0, 40), vx: rnd(-120, 120), vy: rnd(-160, -40), r: rnd(12, 30), life: rnd(.6, 1.3) });
    if (Math.random() < .5) G.shake = Math.max(G.shake, 6);
  }
}

// ---------- pose gallery (?poses=1) for checking keyframes ----------
function drawGallery() {
  ctx.drawImage(paper, 0, 0);
  const keys = (Q.get('poses') || '').length > 1 ? Q.get('poses').split(',') : ['fude', 'yari', 'yumi', 'tate', 'nijimi', 'oni'];
  const states = [['walk', 0], ['walk', 1.6], ['wind', 0], ['hit', 0], ['knock', 0], ['down', 0]];
  ctx.fillStyle = INK; ctx.font = '14px serif'; ctx.textAlign = 'center';
  states.forEach((s, j) => ctx.fillText(s[0] + (s[0] === 'walk' ? s[1] : ''), 150 + j * 190, 30));
  keys.forEach((k, i) => {
    states.forEach(([st, ph], j) => {
      const d = DEFS[k];
      const u = { key: k, d, dir: 1, x: 150 + j * 190, y: 110 + i * 112 + (k === 'oni' ? 0 : 0), lift: 0, rot: 0, alpha: 1, seed: 1, blink: 1, evo: i === 0 && j > 3, flash: 0,
        state: 'walk', st: 0, phase: ph };
      if (st === 'wind') { u.state = 'atk'; u.st = d.wu * .999; }
      if (st === 'hit') { u.state = 'atk'; u.st = d.wu + d.st; }
      if (st === 'knock') { u.state = 'knock'; u.st = 1; }
      if (st === 'down') { u.state = 'down'; u.rot = -1.45; }
      if (k === 'oni') { ctx.save(); ctx.translate(u.x, u.y); ctx.scale(.6, .6); ctx.translate(-u.x, -u.y); drawUnit(u); ctx.restore(); }
      else drawUnit(u);
    });
  });
}

// ---------- loop ----------
function fit() {
  const wide = innerWidth / innerHeight >= 1.3; // landscape: fill the window (crop edges); portrait: letterbox
  const sc = wide ? Math.max(innerWidth / W, innerHeight / H) : Math.min(innerWidth / W, innerHeight / H);
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.style.width = W * sc + 'px'; cv.style.height = H * sc + 'px';
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', fit);

// camera: drag / wheel to scroll the battlefield, arrow keys too
let drag = null;
cv.addEventListener('pointerdown', e => { if (G.collapse && G.collapse.canTap) return G.collapse.go(); drag = { x: e.clientX, cam: G.camX }; });
addEventListener('pointerup', () => drag = null);
addEventListener('pointermove', e => {
  if (!drag) return;
  const k = W / cv.getBoundingClientRect().width;
  G.camX = clamp(drag.cam - (e.clientX - drag.x) * k, 0, WW - W);
});
cv.addEventListener('wheel', e => { G.camX = clamp(G.camX + (e.deltaY + e.deltaX), 0, WW - W); e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') G.camX = clamp(G.camX + 120, 0, WW - W);
  if (e.key === 'ArrowLeft') G.camX = clamp(G.camX - 120, 0, WW - W);
  if (e.key === ' ') fireCannon();
});

let last = performance.now();
function frame(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (G.fast) dt *= 2;
  if (Q.has('poses')) { if (!window.__noGallery) drawGallery(); }
  else if (!window.App || App.cur === 'battle') { update(dt); render(); syncUI(); }
  if (window.App) App.frame(dt);
  requestAnimationFrame(frame);
}

// card icons draw with a different context: drawUnit uses the global `ctx`,
// so swap it temporarily.
const _drawUnit = drawUnit;
drawUnit = function (u) { const c = ctxRef.c; if (c === ctx) return _drawUnit(u); const keep = ctx; ctx = c; try { _drawUnit(u); } finally { ctx = keep; } };

newGame();
loadRigs();
makeBackdrop();
fit();
buildCards();
document.getElementById('grind').onclick = () => {
  if (!G.started || G.over || G.grind >= 6) return;
  if (G.ink < grindCost()) { G.texts.push({ x: G.camX + 330, y: GROUND - 40, v: `墨があと ${Math.ceil(grindCost() - G.ink)} 足りない`, t: 0, note: 1 }); return; }
  G.ink -= grindCost(); G.grind++;
  G.texts.push({ x: G.camX + 330, y: GROUND - 40, v: `墨をする Lv${G.grind}　たまる速さアップ`, t: 0, note: 1 });
};
document.getElementById('cannon').onclick = fireCannon;
if (Q.has('auto')) G.started = true;
requestAnimationFrame(frame);
window.__G = () => G;
window.__deploy = deploy;

// ranged shots of the gacha units: ink orb, wind, fire, gust, thunder, hawk
function drawShot(a) {
  const k = a.kind, x = a.x, y = a.y, dir = Math.sign(a.vx) || 1;
  ctx.save(); ctx.translate(x, y);
  if (k === 'hawk') {
    ctx.scale(dir, 1); ctx.fillStyle = INK; const f = Math.sin(a.t * 40) * 6;
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(0, -6 - f, -16, -10 - f); ctx.quadraticCurveTo(-6, -2, -12, 2); ctx.quadraticCurveTo(-4, 2, -16, 10 + f); ctx.quadraticCurveTo(0, 6 + f, 10, 0); ctx.fill();
  } else if (k === 'thunder') {
    ctx.strokeStyle = '#ffe14a'; ctx.shadowColor = '#fff3a0'; ctx.shadowBlur = 14; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18 * dir, -10); for (let i = 0; i < 5; i++) ctx.lineTo((-10 + i * 7) * dir, (i % 2 ? 8 : -8)); ctx.stroke();
  } else {
    const col = { fox: ['rgba(200,230,255,1)', 'rgba(60,120,255,0)'], petal: ['rgba(255,220,235,1)', 'rgba(240,120,170,0)'], ice: ['rgba(240,250,255,1)', 'rgba(140,200,255,0)'], white: ['rgba(255,255,250,1)', 'rgba(200,200,190,0)'], ink: ['rgba(20,16,14,.95)', 'rgba(20,16,14,0)'], fire: ['rgba(255,200,80,1)', 'rgba(220,60,20,0)'], wind: ['rgba(220,255,230,.9)', 'rgba(140,220,180,0)'], gust: ['rgba(220,255,230,.95)', 'rgba(140,220,180,0)'] }[k] || ['#fff', 'rgba(255,255,255,0)'];
    const r = k === 'gust' ? 26 : k === 'ink' || k === 'white' ? 18 : k === 'petal' || k === 'ice' ? 20 : 14;
    for (let i = 3; i >= 0; i--) {   // short trail
      const g = ctx.createRadialGradient(-dir * i * 10, 0, 0, -dir * i * 10, 0, r * (1 - i * .18));
      g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); ctx.fillStyle = g; ctx.globalAlpha = 1 - i * .22;
      ctx.beginPath(); ctx.arc(-dir * i * 10, 0, r * (1 - i * .18), 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}
