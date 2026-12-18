// Static game data: lantern colors, lineages, species, bosses, draw tables, shop.
// Unit stats (power) are intentionally never shown in the UI — players infer from the HP gauge.

const COLORS = {
  white:   { name: '白',   glow: '#eaf2ff', glow2: '#9fb8ff', rare: false },
  indigo:  { name: '藍',   glow: '#4aa8ff', glow2: '#1b4fd6', rare: false },
  vermil:  { name: '朱',   glow: '#ff6b2c', glow2: '#ff2a55', rare: false },
  gold:    { name: '金',   glow: '#ffd43a', glow2: '#ff9d00', rare: false },
  black:   { name: '黒',   glow: '#b46bff', glow2: '#6a1bd6', rare: false },
  moon:    { name: '銀月', glow: '#d8ecff', glow2: '#7fc4ff', rare: true },
  azure:   { name: '蒼炎', glow: '#2fe0ff', glow2: '#0077ff', rare: true },
  rainbow: { name: '虹',   glow: 'rainbow', glow2: 'rainbow', rare: true },
};
const BASE_COLORS = ['white', 'indigo', 'vermil', 'gold', 'black'];

const LINEAGES = {
  beast:   { name: 'けもの',     noun: '狐',   rare: false },
  bird:    { name: 'とり',       noun: '梟',   rare: false },
  bug:     { name: 'むし',       noun: '蝶',   rare: false },
  doll:    { name: 'にんぎょう', noun: '人形', rare: false },
  tsukumo: { name: 'つくもがみ', noun: '提灯', rare: false },
  dragon:  { name: 'りゅう',     noun: '龍',   rare: true },
  divine:  { name: 'しんじゅう', noun: '麒麟', rare: true },
};
const BASE_LINEAGES = ['beast', 'bird', 'bug', 'doll', 'tsukumo'];

// Hand-named base species (color × lineage).
const BASE_NAMES = {
  beast:   { white: '雪狐',   indigo: '水狼',     vermil: '火狐',   gold: '雷猫',     black: '夜犬' },
  bird:    { white: '月梟',   indigo: '雨燕',     vermil: '炎雀',   gold: '雷鷹',     black: '影鴉' },
  bug:     { white: '霜蝶',   indigo: '水蜻蛉',   vermil: '火蛍',   gold: '雷甲虫',   black: '毒蜂' },
  doll:    { white: '雛こけし', indigo: '水こけし', vermil: '紅だるま', gold: 'からくり武者', black: '夜こけし' },
  tsukumo: { white: '紙提灯', indigo: '唐傘',     vermil: '火鉢',   gold: '招き鈴',   black: '黒急須' },
};

const TIERS = [
  { name: '淡影', mult: 1 },
  { name: '影',   mult: 2.2 },
  { name: '濃影', mult: 4.6 },
  { name: '深影', mult: 9.5 },
  { name: '黒影', mult: 19 },
];

const RARITY_LABEL = ['', '★', '★★', '★★★', '★★★★', '★★★★★'];
// Base minutes to grow, by rarity. Real time; ?speed=N in the URL speeds it up for testing.
const GROW_MIN = { 1: 3, 2: 20, 3: 90, 4: 480, 5: 1440 };
const BASE_POWER = { 1: 10, 2: 16, 3: 26, 4: 46, 5: 82 };
const SPEED = Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1);

function speciesId(color, lineage) { return color + '.' + lineage; }
function species(id) {
  const [color, lineage] = id.split('.');
  const c = COLORS[color], l = LINEAGES[lineage];
  let rarity, name;
  if (!c.rare && !l.rare) {
    const lb = { beast: 0, bird: 0, bug: 1, doll: 1, tsukumo: 2 }[lineage];
    const cb = { white: 0, indigo: 0, vermil: 0, gold: 1, black: 1 }[color];
    rarity = 1 + Math.min(2, lb + cb);
    name = BASE_NAMES[lineage][color];
  } else {
    rarity = c.rare && l.rare ? 5 : 4;
    name = c.name + l.noun;
  }
  return { id, color, lineage, rarity, name, growMs: GROW_MIN[rarity] * 60000 };
}
const ALL_SPECIES = [];
for (const c of Object.keys(COLORS)) for (const l of Object.keys(LINEAGES)) if (c !== 'rainbow') ALL_SPECIES.push(species(speciesId(c, l)));

// Items. Fire = 灯火 (fusion material). Charm = 身代わり札 (insurance).
const ITEM_INFO = {
  charm: { name: '身代わり札', desc: '戦闘前に影へ付けておくと、突撃で倒れても一度だけ身代わりになって宿へ戻る。' },
};
function fireName(color) { return COLORS[color].name + 'の灯火'; }
function itemName(key) {
  if (key.startsWith('fire:')) return fireName(key.slice(5));
  if (key.startsWith('seed:')) { const [b, q] = key.slice(5).split('@'); return species(b).name + (q ? 'の上灯芯' : 'の灯芯'); }
  return (ITEM_INFO[key] || { name: key }).name;
}

// Fusion: tier t → t+1. Own color needs more; rare-color units also need their rare fire.
function fusionNeeds(unit) {
  const sp = species(unit.species), t = unit.tier, need = {};
  for (const c of BASE_COLORS) need['fire:' + c] = (c === sp.color ? 3 : 1) * (t + 1);
  if (COLORS[sp.color].rare && sp.color !== 'rainbow') need['fire:' + sp.color] = t + 1;
  return need;
}
function fusionMs(unit) {
  const sp = species(unit.species);
  return [10, 60, 240, 720][unit.tier] * 60000 * (1 + (sp.rarity - 1) * 0.5);
}

// Bosses. hp(lv) = hp * growth^(lv-1). Drops: weights are hidden; only names are listed in the UI.
const BOSSES = [
  { id: 'tanuki', name: '迷い影の子狸', kind: 'campaign', order: 1, leveled: false, hp: 55, limitMin: 10, weak: null, reqLv: 1, xp: 25, coin: 60, fuku: 1,
    drops: [{ k: 'fire:white', w: 40, q: [2, 3] }, { k: 'seed:white.beast', w: 30, q: [1, 2] }, { k: 'fire:vermil', w: 30, q: [1, 2] }] },
  { id: 'frog', name: '泥かぶり大蛙', kind: 'campaign', order: 2, leveled: true, hp: 160, growth: 1.28, limitMin: 60, weak: { color: 'vermil' }, reqLv: 2, xp: 40, coin: 90, fuku: 1,
    drops: [{ k: 'fire:vermil', w: 40, q: [2, 4] }, { k: 'fire:indigo', w: 25, q: [1, 3] }, { k: 'seed:vermil.bird', w: 25, q: [1, 2] }, { k: 'seed:indigo.bird', w: 10, q: [1, 1] }] },
  { id: 'moth', name: '灯喰いの大蛾', kind: 'campaign', order: 3, leveled: true, hp: 380, growth: 1.28, limitMin: 180, weak: { lineage: 'bird' }, reqLv: 4, xp: 70, coin: 150, fuku: 2,
    drops: [{ k: 'fire:gold', w: 40, q: [2, 4] }, { k: 'seed:gold.bug', w: 20, q: [1, 1] }, { k: 'seed:white.bug', w: 25, q: [1, 2] }, { k: 'fire:white', w: 15, q: [3, 5] }] },
  { id: 'kappa', name: '古井戸の河童', kind: 'campaign', order: 4, leveled: true, hp: 800, growth: 1.28, limitMin: 360, weak: { color: 'gold' }, reqLv: 6, xp: 110, coin: 240, fuku: 2,
    drops: [{ k: 'fire:indigo', w: 35, q: [3, 5] }, { k: 'seed:indigo.doll', w: 25, q: [1, 2] }, { k: 'seed:white.doll', w: 25, q: [1, 2] }, { k: 'charm', w: 4, q: [1, 1] }, { k: 'fire:black', w: 11, q: [1, 3] }] },
  { id: 'yakoto', name: '百目の夜行灯', kind: 'campaign', order: 5, leveled: false, hp: 2600, limitMin: 720, weak: { lineage: 'tsukumo' }, reqLv: 8, xp: 260, coin: 600, fuku: 4,
    drops: [{ k: 'fire:black', w: 35, q: [3, 6] }, { k: 'seed:black.tsukumo', w: 25, q: [1, 2] }, { k: 'seed:gold.tsukumo', w: 25, q: [1, 2] }, { k: 'seed:moon.beast', w: 3, q: [1, 1] }, { k: 'charm', w: 12, q: [1, 1] }] },
  { id: 'nushi', name: '沼の主', kind: 'nushi', leveled: true, hp: 260, growth: 1.3, limitMin: 240, weak: { color: 'black' }, reqLv: 3, xp: 60, coin: 140, fuku: 1,
    drops: [{ k: 'fire:white', w: 18, q: [2, 4] }, { k: 'fire:indigo', w: 18, q: [2, 4] }, { k: 'fire:vermil', w: 18, q: [2, 4] }, { k: 'fire:gold', w: 18, q: [2, 4] }, { k: 'fire:black', w: 18, q: [2, 4] }, { k: 'charm', w: 3, q: [1, 1] }, { k: 'fire:azure', w: 1, q: [1, 1] }, { k: 'seed:azure.bird', w: 1, q: [1, 1] }] },
  { id: 'wander', name: 'さまよい影', kind: 'wander', leveled: false, hp: 90, limitMin: 20, weak: null, reqLv: 1, xp: 18, coin: 45, fuku: 0, scaleWithPlayer: true,
    drops: [{ k: 'fire:white', w: 20, q: [1, 3] }, { k: 'fire:indigo', w: 20, q: [1, 3] }, { k: 'fire:vermil', w: 20, q: [1, 3] }, { k: 'fire:gold', w: 20, q: [1, 3] }, { k: 'fire:black', w: 20, q: [1, 3] }] },
];
const WANDER_EVERY_MS = 30 * 60000;   // a wandering shadow appears every 30 min (real time)
const WANDER_STAYS_MS = 25 * 60000;
const WEAK_MULT = 3;

// Draw tables. Paid draw rates MUST stay published in the UI (JOGA guideline); free draw shown too.
function drawPool() {
  const ssr = [
    ...BASE_LINEAGES.map((l) => 'seed:moon.' + l),
    ...BASE_LINEAGES.map((l) => 'seed:azure.' + l),
    ...BASE_COLORS.map((c) => 'seed:' + c + '.dragon'),
  ];
  const sr = ['charm', 'fire:moon', 'fire:azure'];
  const r = ALL_SPECIES.filter((s) => s.rarity === 3).map((s) => 'seed:' + s.id).concat(BASE_COLORS.map((c) => 'fire:' + c + '*5'));
  const n = ALL_SPECIES.filter((s) => s.rarity === 2).map((s) => 'seed:' + s.id).concat(BASE_COLORS.map((c) => 'fire:' + c + '*2'));
  return { SSR: ssr, SR: sr, R: r, N: n };
}
const DRAWS = {
  paid: { name: '灯珠くじ', cost: 30, cost10: 300, rates: { SSR: 3, SR: 12, R: 35, N: 50 }, pity: 100 },
  free: { name: '福灯くじ', cost: 1, rates: { SSR: 0.5, SR: 4, R: 25.5, N: 70 } },
};

// Paid products (demo). Prices in JPY incl. tax.
const GEM_PACKS = [
  { id: 'gem60', gems: 60, yen: 610 },
  { id: 'gem130', gems: 130, yen: 1220 },
  { id: 'gem400', gems: 400, yen: 3680 },
  { id: 'gem1100', gems: 1100, yen: 9800 },
];
const GEM_ITEMS = [
  { id: 'lantern', name: '灯籠 +1', desc: '庭に置ける灯籠。育てられる数が増える（最大12・灯銭でも買える）', gems: 80 },
  { id: 'rooms', name: '宿 +5部屋', desc: '収穫した影を置ける数が増える（最大40）', gems: 50 },
  { id: 'charm3', name: '身代わり札 ×3', desc: '消耗品', gems: 60 },
  { id: 'deck', name: 'デッキ枠 +2', desc: 'デッキに入れられる影が増える（最大14）', gems: 100 },
];
// Monthly spend caps by age bracket (typical JP platform practice for minors).
const AGE_CAPS = { u16: 5000, u20: 10000, adult: Infinity };

// Shop (灯芯屋): lowest rarity wicks only, unlocked by player level. Higher level unlocks 上灯芯 (better quality).
// Internally a wick is still keyed 'seed:<species>'.
const SHOP = [
  { k: 'seed:white.beast', price: 30, lv: 1 }, { k: 'seed:vermil.beast', price: 30, lv: 1 },
  { k: 'seed:white.bird', price: 30, lv: 1 }, { k: 'seed:vermil.bird', price: 30, lv: 1 },
  { k: 'seed:indigo.beast', price: 40, lv: 3 }, { k: 'seed:indigo.bird', price: 40, lv: 3 },
  { k: 'seed:white.beast', price: 120, lv: 8, quality: 1.2 }, { k: 'seed:vermil.bird', price: 120, lv: 8, quality: 1.2 },
];

// ---------- 庭 (top-down garden grid) ----------
// Land is a grid; you start with the middle and buy plots outward. Anything bought is placed on a
// cell: lanterns grow shadows, decorations add 風情 and speed up nearby lanterns, stalls and the
// firefly marsh produce coins / 灯火 over real time.
const GARDEN = { cols: 10, rows: 10, open: [1, 1, 8, 8] };   // open: x, y, w, h of the starting land
const DECOR = {
  lantern:      { name: '灯籠',       img: 'g-lantern',      kind: 'lantern', desc: '灯芯をともして影を育てる' },
  stonelantern: { name: '石灯籠',     img: 'g-stonelantern', price: 120, fuzei: 3, boost: 0.06, max: 8, desc: 'まわりの灯籠が6%早く育つ' },
  bamboo:       { name: '竹垣',       img: 'g-bamboo',       price: 90,  fuzei: 2, boost: 0.03, max: 12, desc: 'まわりの灯籠が3%早く育つ' },
  flowers:      { name: '紫陽花の花壇', img: 'g-flowers',    price: 150, fuzei: 4, boost: 0.04, max: 8, desc: 'まわりの灯籠が4%早く育つ' },
  pine:         { name: '庭松',       img: 'g-pine',         price: 180, fuzei: 4, boost: 0.05, max: 6, lv: 2, desc: 'まわりの灯籠が5%早く育つ' },
  lights:       { name: '提灯飾り',   img: 'g-lights',       price: 220, fuzei: 5, boost: 0.08, max: 6, lv: 3, desc: 'まわりの灯籠が8%早く育つ' },
  pond:         { name: '鯉の池',     img: 'g-pond',         price: 450, fuzei: 8, boost: 0.06, max: 2, lv: 3, w: 2, h: 2, desc: '大きい。まわりの灯籠が6%早く育つ' },
  torii:        { name: '小さな鳥居', img: 'g-torii',        price: 600, fuzei: 10, boost: 0.12, max: 2, lv: 5, desc: 'まわりの灯籠が12%早く育つ' },
  stall:        { name: '夜の屋台',   img: 'g-stall',        price: 400, fuzei: 3, max: 3, lv: 2, kind: 'stall', w: 2, h: 2, every: 10, yield: 12, cap: 12,
                  desc: '影の客が来て、10分ごとに灯銭12（風情が高いほど増える。最大12回分たまる）' },
  marsh:        { name: '蛍の水辺',   img: 'g-marsh',        price: 350, fuzei: 3, max: 3, lv: 3, kind: 'marsh', every: 40, cap: 4,
                  desc: '40分ごとに蛍が灯火を1つ落とす（色はランダム・最大4つ）' },
};
const LANTERN_MAX = 12;
const BOOST_CAP = 0.6;
function lanternCoinPrice(owned) { return 150 + Math.max(0, owned - 4) * 150; }
function plotPrice(opened) { return Math.round(60 * Math.pow(1.16, Math.max(0, opened - 64))); }
