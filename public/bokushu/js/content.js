// 墨守絵巻 — content: new units and enemies, three chapters of pages, 裏の滲み, お宝, lore, costumes.
// Loaded after game.js (DEFS, ROSTER …) and before app.js. World notes: docs/world.md

// ---------- new allies ----------
const NEW_UNITS = {
  neko: { name: '野良猫', cost: 70, cd: 2, hp: 110, atk: 20, range: 40, speed: 96, rate: .8, wu: .2, st: .07, rc: .26, kb: 2, w: 'sword', hat: 'none', s: .88, col: '#3b4f7a', star: 1, vs: { '獣': 1.6 }, abil: '素早く、獣に強い' },
  sumo: { name: '米俵担ぎ', cost: 150, cd: 5, hp: 760, atk: 28, range: 40, speed: 40, rate: 1.6, wu: .34, st: .1, rc: .42, kb: 4, w: 'club', hat: 'none', s: 1.15, col: '#5a3a2a', star: 2, kbc: { tr: '硬', p: .35 }, tough: { '硬': .7 }, abil: '硬い滲みを押し返す（35%）' },
  chochin: { name: '灯り番の子', cost: 120, cd: 3.5, hp: 110, atk: 22, range: 200, speed: 50, rate: 1.5, wu: .4, st: .08, rc: .4, kb: 3, w: 'bow', hat: 'none', shot: 'fire', area: 40, s: .95, col: '#b8402a', star: 2, vs: { '白': 2.2 }, abil: '火の玉。白い滲みによく燃える' },
  tanuki: { name: '子狸', cost: 90, cd: 2.6, hp: 260, atk: 24, range: 44, speed: 60, rate: 1.1, wu: .3, st: .08, rc: .32, kb: 3, w: 'club', hat: 'none', s: .95, col: '#7a5a3a', star: 1, rar: 'R', gacha: 1, tough: { '濃': .7 }, abil: '打たれ強い。濃い滲みに強気' },
  tengu: { name: '烏天狗', cost: 190, cd: 5, hp: 220, atk: 32, range: 190, speed: 70, rate: 1.6, wu: .4, st: .08, rc: .4, kb: 3, w: 'bow', hat: 'none', shot: 'gust', area: 60, s: 1, col: '#2a2a3a', star: 2, rar: 'SR', gacha: 1, kbc: { tr: '獣', p: .4 }, abil: '羽うちわで獣をふっとばす（40%）' },
  musha: { name: '朱鎧武者', cost: 260, cd: 7, hp: 900, atk: 70, range: 60, speed: 46, rate: 1.4, wu: .36, st: .08, rc: .4, kb: 3, w: 'sword', hat: 'kabuto', s: 1.08, col: '#a8321a', star: 2, rar: 'SR', gacha: 1, vs: { '白': 1.6, '硬': 1.3 }, abil: '堅くて強い。白と硬に強い' },
  kyubi: { name: '九尾姫', cost: 500, cd: 15, hp: 820, atk: 120, range: 220, speed: 44, rate: 2.4, wu: .5, st: .1, rc: .5, kb: 3, w: 'bow', hat: 'none', shot: 'fox', area: 110, s: 1.1, col: '#e8e0f0', star: 3, rar: 'UR', gacha: 1, vs: { '白': 2.4 }, abil: '狐火の範囲攻撃・白い滲みに超ダメージ' },
  shuten: { name: '酒呑丸', cost: 540, cd: 16, hp: 1800, atk: 160, range: 70, speed: 40, rate: 2.6, wu: .6, st: .1, rc: .6, kb: 4, w: 'club', hat: 'none', area: 120, s: 1.2, col: '#c8401a', star: 3, rar: 'UR', gacha: 1, vs: { '硬': 2 }, abil: '鉄棒の範囲攻撃・硬い滲みに超ダメージ' },
  sakura: { name: '桜姫', cost: 460, cd: 13, hp: 900, atk: 70, range: 190, speed: 46, rate: 2, wu: .45, st: .1, rc: .5, kb: 3, w: 'bow', hat: 'none', shot: 'petal', area: 140, s: 1.08, col: '#e88aa8', star: 3, rar: 'UR', gacha: 1, stop: { tr: '*', p: .45, t: 1.4 }, heal: 30, abil: '花吹雪で止め、まわりの兵を少し癒やす' },
  yuki: { name: '雪舞', cost: 480, cd: 14, hp: 860, atk: 90, range: 200, speed: 44, rate: 2.2, wu: .5, st: .1, rc: .5, kb: 3, w: 'bow', hat: 'none', shot: 'ice', area: 120, s: 1.08, col: '#a8c8e8', star: 3, rar: 'UR', gacha: 1, stop: { tr: '*', p: .7, t: 2 }, abil: '吹雪で範囲を凍らせる（70%）' },
};
// ---------- new enemies (第二帖: 獣と濃い滲み / 第三帖: 白い滲み) ----------
const NEW_FOES = {
  karasu: { name: '滲み鴉', hp: 80, atk: 14, range: 34, speed: 132, rate: .8, wu: .18, st: .07, rc: .25, kb: 1, w: 'claw', s: .85, enemy: 1, bounty: 20, traits: ['獣'] },
  saru: { name: '滲み猿', hp: 170, atk: 22, range: 40, speed: 104, rate: .9, wu: .2, st: .07, rc: .28, kb: 2, w: 'claw', s: .9, enemy: 1, bounty: 35, traits: ['獣'] },
  sobo: { name: '墨坊主', hp: 230, atk: 26, range: 180, speed: 40, rate: 2, wu: .5, st: .08, rc: .45, kb: 2, w: 'bow', shot: 'ink', s: 1.05, enemy: 1, bounty: 60, traits: ['濃'] },
  fudo: { name: '喰われ不動', hp: 2600, atk: 140, range: 90, speed: 22, rate: 2.8, wu: .8, st: .1, rc: .7, kb: 6, w: 'club', s: 1.9, area: 90, enemy: 1, bounty: 400, traits: ['濃', '硬'] },
  shiki: { name: '白式', hp: 150, atk: 20, range: 40, speed: 72, rate: 1, wu: .24, st: .07, rc: .3, kb: 2, w: 'claw', s: .95, enemy: 1, bounty: 30, traits: ['白'] },
  gissha: { name: '白牛車', hp: 900, atk: 40, range: 50, speed: 30, rate: 1.8, wu: .4, st: .1, rc: .45, kb: 3, w: 'club', s: 1.45, enemy: 1, bounty: 120, traits: ['白', '硬'] },
  shirooni: { name: '白鬼', hp: 1800, atk: 110, range: 80, speed: 26, rate: 2.6, wu: .75, st: .1, rc: .7, kb: 5, w: 'club', s: 1.85, area: 70, enemy: 1, bounty: 260, traits: ['白', '硬'] },
  hakubyo: { name: '白描', hp: 4200, atk: 150, range: 230, speed: 24, rate: 2.4, wu: .6, st: .1, rc: .6, kb: 6, w: 'bow', shot: 'white', area: 100, s: 1.5, enemy: 1, bounty: 600, traits: ['白', '濃'] },
};
for (const [k, d] of Object.entries(Object.assign({}, NEW_UNITS, NEW_FOES))) { d.s *= US; DEFS[k] = d; }
BASE_UNITS.push('neko', 'sumo', 'chochin');
GACHA_UNITS.push('tanuki', 'tengu', 'musha', 'kyubi', 'shuten', 'sakura', 'yuki');
ROSTER.splice(0, ROSTER.length, ...BASE_UNITS, ...GACHA_UNITS);
TRAIT_EYE['白'] = '#f4f0e6';
const FOES = ['nijimi', 'inu', 'kata', 'oni', 'karasu', 'saru', 'sobo', 'fudo', 'shiki', 'gissha', 'shirooni', 'hakubyo'];

// ---------- 一形 → 二形 → 三形 ----------
// 一形 Lv10 → 二形 Lv1 automatically. 二形 Lv20 + 色×3 → 三形 Lv1. 三形 caps at Lv40.
const FORM_CAP = { 1: 10, 2: 20, 3: 40 };
const FORM_LABEL = { 1: '一形', 2: '二形', 3: '三形' };
const FORM_NAME = {   // [二形, 三形]
  kami: ['紙鎧の足軽', '千羽鶴武者'], fude: ['筆足軽', '墨染の剣豪'], tate: ['硯盾', '端渓の守'], yari: ['長柄描き', '青龍槍'], yumi: ['弓絵師', '天弓絵師'],
  byobu: ['屏風衛', '六曲の城'], daihitsu: ['大筆僧', '一筆大僧正'], neko: ['猫又描き', '化け猫'], sumo: ['墨力士', '横綱墨山'], chochin: ['提灯持ち', '提灯お化け'],
  kaeru: ['蛙絵師', '蝦蟇仙人'], ema: ['絵馬巫女', '神馬の巫女'], ougi: ['扇舞', '天扇舞'], tanuki: ['狸絵師', '分福大狸'], taka: ['大鷹匠', '鷹翼の将'],
  onigawara: ['金鯱鬼瓦', '大屋根の鬼'], tengu: ['大天狗', '天狗の王'], musha: ['赤備えの将', '朱漆騎馬大将'], ryu: ['龍乗りの子', '雲龍'], suzaku: ['炎翼の姫', '鳳凰'],
  fujin: ['雲乗り風神', '風神屏風'], raijin: ['雷鼓の神', '雷獣'], kyubi: ['金毛の妃', '白面九尾'], shuten: ['大江の若鬼', '酒呑童子'], sakura: ['八重桜の姫', '千年桜'],
  yuki: ['雪女', '六花の女王'],
};
// 三形 needs 3 of one 色: ★1/良筆 朱, ★2/名筆 藍, ★3/神筆 金
const evoPig = k => { const d = DEFS[k], t = d.rar ? { R: 1, SR: 2, UR: 3 }[d.rar] : d.star; return ['shu', 'ai', 'kin'][t - 1]; };
const EVO3_N = 3;
const PIG_ZENI = { shu: 200, ai: 500, kin: 1500 };   // 色 nobody can use any more turns into 絵銭

// ---------- chapters and pages ----------
const CHAPTERS = [
  { id: 1, name: '第一帖　にじむ村', map: 'bg-map', story: 'bg-story1', end: 'bg-story2' },
  { id: 2, name: '第二帖　水墨の山寺', map: 'bg-map2', story: 'bg-story3', end: 'bg-story3', need: '1-48' },
  { id: 3, name: '第三帖　白の都', map: 'bg-map3', story: 'bg-story4', end: 'bg-story4', need: '2-48' },
];
const L = (sp, t) => sp + '|' + t;   // speaker line
const PAGES = [
  // ---- 第一帖 ----
  ['1-1', '一　村はずれ', 1800, 12, 1, 120, 5, ['nijimi', 'nijimi', 'inu'], [10, 78], 'bg-b1',
    ['村はずれの頁が、端から黒く滲んでいる。', L('コマ', '師匠の筆、借りるね。'), L('コマ', 'まずは、ここから。')]],
  ['1-2', '二　井戸端', 2000, 11, .9, 150, 5, ['nijimi', 'inu', 'inu', 'kata'], [22, 60], 'bg-b2',
    ['井戸の水まで墨色だ。', '滲みは水を伝って広がるらしい。']],
  ['1-3', '三　田んぼ道', 2200, 11, 1, 170, 6, ['nijimi', 'inu', 'inu'], [35, 72], 'bg-b1',
    ['稲穂の絵が、ところどころ白く抜けている。', L('コマ', '喰われたところは、あとで描き直そう。')]],
  ['1-4', '四　鎮守の森', 2300, 10, 1, 190, 6, ['nijimi', 'kata', 'inu'], [45, 56], 'bg-b2',
    ['森の奥の祠が、黒い糸のような滲みに巻かれていた。', L('コマ', '神さまの絵まで喰うなんて。')]],
  ['1-5', '五　祭りの広場', 2500, 10, 1, 210, 6, ['nijimi', 'inu', 'kata', 'kata'], [31, 40], 'bg-b3',
    ['今年の祭りの絵は、太鼓の音ごと消えていた。', L('コマ', '屏風の衛士を描こう。あれなら固い滲みも止められる。')]],
  ['1-6', '六　庄屋の蔵', 2700, 10, 1.05, 230, 7, ['inu', 'kata', 'kata', 'nijimi'], [45, 28], 'bg-b2',
    ['蔵の中の米俵の絵が、ひとつ残らず黒い。', L('コマ', '力の強い子がほしい……そうだ、お相撲さん。')]],
  ['1-7', '七　柿の木坂', 2900, 9, 1.05, 260, 7, ['inu', 'inu', 'kata', 'nijimi'], [60, 40], 'bg-b1',
    ['坂の上から、墨の匂いが流れてくる。', L('コマ', 'この先に、割れた墨壺がある。')]],
  ['1-8', '八　割れた墨壺', 3200, 9, 1, 300, 8, ['nijimi', 'inu', 'kata', 'kata'], [73, 22], 'bg-b3',
    ['村の真ん中に、あの大きな墨壺が転がっていた。', '割れ目から、まだ滲みがこぼれ続けている。'],
    { post: ['壺の底に、細い筆の跡が残っていた。', L('コマ', '滲みは勝手に生まれたんじゃない。'), L('コマ', '……誰かが、描いてる。'), '筆の跡は、北の山へ続いていた。', '（第二帖へ続く）'], kin: 150 }],
  // ---- 第二帖 ----
  ['2-1', '一　山の入口', 3000, 11, 1, 300, 8, ['saru', 'nijimi', 'inu'], [12, 80], 'bg-b4',
    ['山水画の山が、ふもとから白く抜けていく。', L('コマ', '師匠も、この山に来たのかな。')], { ch: 2, emul: 1.9 }],
  ['2-2', '二　松の石段', 3200, 11, 1, 320, 8, ['saru', 'karasu', 'nijimi'], [24, 64], 'bg-b4',
    ['石段の上から、黒い鴉が群れで降りてくる。', L('コマ', '速い……！　前に壁を。')], { ch: 2, emul: 1.9 }],
  ['2-3', '三　谷の吊り橋', 3400, 10, 1.05, 350, 9, ['karasu', 'saru', 'kata'], [38, 74], 'bg-b5',
    ['吊り橋の板に、見覚えのある筆跡。', L('コマ', 'これ、師匠の字だ！'), '「北へ。寺で待つ」とだけあった。'], { ch: 2, emul: 2 }],
  ['2-4', '四　滝見の茶屋', 3600, 10, 1.05, 370, 9, ['sobo', 'saru', 'nijimi'], [50, 58], 'bg-b5',
    ['滝の裏で、墨の坊主がお経を唱えている。', '唱えるたびに、滲みが濃くなる。', L('コマ', '灯りを描いて、照らしてやる。')], { ch: 2, emul: 2.1 }],
  ['2-5', '五　苔むす参道', 3900, 9, 1.05, 400, 9, ['sobo', 'karasu', 'kata', 'saru'], [36, 42], 'bg-b4',
    ['参道の灯籠が、ひとつずつ消えていく。'], { ch: 2, emul: 2.2 }],
  ['2-6', '六　山門', 4200, 9, 1.1, 430, 10, ['sobo', 'saru', 'kata', 'kata'], [50, 28], 'bg-b6',
    ['山門の仁王の絵が、片方だけ喰われていた。', L('コマ', 'もう片方は、まだ戦ってる。')], { ch: 2, emul: 2.3 }],
  ['2-7', '七　本堂の裏', 4500, 9, 1.1, 470, 10, ['sobo', 'karasu', 'saru', 'oni'], [64, 40], 'bg-b6',
    ['本堂の裏に、師匠の筆箱が落ちていた。', '中は空っぽだった。'], { ch: 2, emul: 2.4 }],
  ['2-8', '八　喰われ不動', 5000, 8, 1.1, 550, 10, ['sobo', 'saru', 'kata', 'karasu'], [76, 22], 'bg-b6',
    ['寺の守り本尊、不動明王の大きな絵が――', '黒く、喰われて、動いていた。', L('コマ', '……ごめんね。すぐ、もとに戻すから。')],
    { ch: 2, emul: 2.5, heavy: 'fudo', post: ['不動明王の絵が、静かに色を取り戻した。', '絵の裏に、師匠の書き置きが貼ってあった。', L('墨斎', 'コマへ。滲みを描いているのは、白描という絵師だ。'), L('墨斎', '私の兄弟子だった男だ。私の筆では、もう届かない。'), L('墨斎', '都へ行け。お前の色なら、届くかもしれない。'), L('コマ', '……師匠。'), '（第三帖へ続く）'], kin: 200 }],
  // ---- 第三帖 ----
  ['3-1', '一　都の外れ', 5000, 10, 1, 600, 10, ['shiki', 'shiki', 'saru'], [14, 74], 'bg-b7',
    ['都は、音もなく白かった。', '人の絵も、家の絵も、線だけ残して色が抜けている。', L('コマ', 'ここが、白描の都……。')], { ch: 3, emul: 3.2 }],
  ['3-2', '二　柳の大路', 5300, 10, 1, 630, 10, ['shiki', 'karasu', 'shiki', 'sobo'], [28, 58], 'bg-b7',
    ['白い紙の兵が、行列を組んで歩いてくる。', L('コマ', '紙なら……燃える！　提灯持ち、お願い。')], { ch: 3, emul: 3.3 }],
  ['3-3', '三　牛車の辻', 5600, 9, 1.05, 660, 11, ['gissha', 'shiki', 'shiki'], [42, 70], 'bg-b7',
    ['空っぽの牛車が、誰も乗せずに走り回る。'], { ch: 3, emul: 3.4 }],
  ['3-4', '四　朱雀門', 6000, 9, 1.05, 700, 11, ['gissha', 'shiki', 'sobo', 'saru'], [55, 52], 'bg-b8',
    ['朱塗りの門が、真っ白に塗りつぶされていた。', L('白描', '色は、いずれ滲む。'), L('白描', 'だから消した。それだけのことだ。'), L('コマ', '声……！？　どこにいるの！')], { ch: 3, emul: 3.5 }],
  ['3-5', '五　内裏の庭', 6400, 9, 1.1, 740, 11, ['shiki', 'gissha', 'karasu', 'shiki'], [40, 36], 'bg-b8',
    ['池の鯉の絵が、白い紙きれになって浮いている。'], { ch: 3, emul: 3.6 }],
  ['3-6', '六　白い蔵書殿', 6800, 8, 1.1, 780, 12, ['shiki', 'gissha', 'sobo', 'shiki'], [56, 26], 'bg-b9',
    ['絵巻の棚が、どこまでも白紙で続いている。', '一本だけ、色の残った巻物があった。', L('コマ', 'これ……師匠の絵だ。知らない女の人の絵。')], { ch: 3, emul: 3.8 }],
  ['3-7', '七　白の塔', 7300, 8, 1.15, 830, 12, ['gissha', 'shiki', 'sobo', 'saru'], [70, 38], 'bg-b9',
    ['塔の階段を上るたび、足もとの色が薄くなる。', L('コマ', '描けば、守れる。……描けば、守れる。')], { ch: 3, emul: 4 }],
  ['3-8', '八　白描', 8000, 7, 1.15, 900, 12, ['shiki', 'gissha', 'sobo', 'shiki'], [80, 16], 'bg-b9',
    ['塔のてっぺんで、白い衣の絵師が筆を置いた。', L('白描', '墨斎の弟子か。あいつは、色を描きすぎた。'), L('白描', 'だから、あの子は――私たちの妹弟子は、滲みに喰われた。'), L('コマ', 'だからって、全部消していいわけない！')],
    { ch: 3, emul: 4.2, heavy: 'hakubyo', post: ['白描の白い筆が、二つに折れた。', 'そのとき、蔵書殿の巻物から、女の人の絵が抜け出してきた。', L('白描', '……お前、まだ、そこにいたのか。'), '白描は、何も言わずに都を去った。', '都に、少しずつ色が戻りはじめた。', L('コマ', '師匠、見てる？　ちゃんと、守れたよ。'), '（つづく）'], kin: 300 }],
  // ---- 外伝 ----
  ['g1', '外伝　朱の滝', 2600, 5, 1.3, 100, 10, ['inu', 'kata', 'nijimi'], [58, 86], 'bg-g1',
    ['滝つぼに、色がまだ残っているという。', '滲みが濃い。気をつけて。'], { gaiden: true, need: '1-2', drops: [['kin', .03], ['ai', .10], ['shu', .40]] }],
  ['g2', '外伝　竹林の蛍', 4000, 5, 1.3, 260, 12, ['saru', 'karasu', 'sobo'], [86, 70], 'bg-g2',
    ['蛍の光は、藍の色をしているらしい。'], { ch: 2, emul: 2.2, gaiden: true, need: '2-2', drops: [['kin', .05], ['ai', .30], ['shu', .45]] }],
  ['g3', '外伝　月の湖', 6500, 5, 1.3, 500, 15, ['shiki', 'gissha', 'sobo'], [86, 78], 'bg-g3',
    ['湖に映る月だけは、白描にも消せなかった。', '金の光が、水の底で揺れている。'], { ch: 3, emul: 3.6, gaiden: true, need: '3-2', drops: [['kin', .14], ['ai', .35], ['shu', .4]] }],
];
// Each chapter has 48 pages in 8 places of 6. The table above holds each place's climax (its 6th page):
// story, enemies, background, 裏の滲み and お宝 live there; the 5 pages before it ramp up toward it.
const PER_CH = 48, SEG = 6;
const KANSU = ['一', '二', '三', '四', '五', '六'];
const KEYS = {};   // old key id ('1-3') → page id ('1-18')
const STAGES_ALL = [];
{
  const chHeavy = { 1: 'oni', 2: 'oni', 3: 'shirooni' };
  const harsh = { 1: 1, 2: 3, 3: 2.2 };   // from 第二帖 on, the main chapters are meant to be unfair
  let prevByCh = {};
  for (const [id, name, ebase, boss, pace, zeni, ki, mix, pos, bg, pre, x = {}] of PAGES) {
    const ch = x.ch || 1;
    if (x.gaiden) {
      STAGES_ALL.push(Object.assign({ id, ch, chName: CHAPTERS[ch - 1].name, name, ebase, boss, pace, zeni, ki, mix, bg, pre, emul: (x.emul || 1) * harsh[ch], heavy: chHeavy[ch], kin: 10 }, x, { emul: (x.emul || 1) * harsh[ch], need: { g1: '1-12', g2: '2-12', g3: '3-12' }[id] }));
      continue;
    }
    const j = +id.split('-')[1], place = name.split('　')[1];
    const prev = prevByCh[ch] || { ebase: ebase * .8, emul: (x.emul || 1) * .92, zeni: zeni * .8 };
    for (let s = 1; s <= SEG; s++) {
      const n = (j - 1) * SEG + s, f = s / SEG, key = s === SEG, pid = `${ch}-${n}`;
      const em = ((prev.emul + ((x.emul || 1) - prev.emul) * f)) * harsh[ch];
      STAGES_ALL.push({
        id: pid, ch, chName: CHAPTERS[ch - 1].name, n, name: `${place}　${KANSU[s - 1]}`, place, key,
        ebase: Math.round(prev.ebase + (ebase - prev.ebase) * f), boss: key ? boss : boss + 1, pace: key ? pace : Math.min(pace, 1),
        zeni: Math.round(prev.zeni + (zeni - prev.zeni) * f), ki, mix: s <= 2 && prev.mix ? prev.mix : mix, bg, emul: +em.toFixed(2),
        heavy: key && x.heavy ? x.heavy : chHeavy[ch],
        pre: s === 1 ? pre : null, post: key ? x.post : null, kin: key ? (x.kin || 30) : 5,
        need: n > 1 ? `${ch}-${n - 1}` : ch > 1 ? `${ch - 1}-${PER_CH}` : undefined,
      });
      if (ch >= 2) { const st = STAGES_ALL[STAGES_ALL.length - 1]; st.pace = +(st.pace * 1.35).toFixed(2); st.boss = Math.max(5, st.boss - 2); }   // 第二帖から: more and heavier waves
      if (ch === 1 && n <= 24) { const st = STAGES_ALL[STAGES_ALL.length - 1], e = .4 + n * .025; st.emul = +(st.emul * e).toFixed(2); st.ebase = Math.round(st.ebase * (.55 + n * .019)); }   // a gentle start
      if (key) KEYS[id] = pid;
    }
    prevByCh[ch] = { ebase, emul: x.emul || 1, zeni, mix };
  }
}
// 番外　夜の絵巻: opens with 第二帖. Every page has its own 掟 (rule) — a different kind of puzzle.
const RULES = {
  five: { n: '五人の掟', d: '編成の先頭5体だけ出陣できる' },
  low: { n: '素朴の掟', d: '★1と良筆の兵だけ出陣できる' },
  nobrush: { n: '無筆の掟', d: '大筆が使えない' },
  flood: { n: '大水の掟', d: '墨が2倍たまるが、滲みも2倍来る' },
  swift: { n: '疾風の掟', d: '滲みの足がとても速い' },
  cheap: { n: '倹約の掟', d: '墨200以下の兵だけ出陣できる' },
};
CHAPTERS.push({ id: 'x', name: '番外　夜の絵巻', map: 'bg-g3', story: 'bg-g2', end: 'bg-g3', need: '1-48', extra: true });
const EXTRA = [
  ['夜道', 'five', ['nijimi', 'inu', 'kata'], 'bg-g2'], ['月見の丘', 'low', ['inu', 'inu', 'kata'], 'bg-g3'], ['夜の竹林', 'swift', ['inu', 'saru', 'nijimi'], 'bg-g2'],
  ['湖の舟', 'flood', ['nijimi', 'kata', 'inu'], 'bg-g3'], ['無灯の寺', 'nobrush', ['sobo', 'kata', 'saru'], 'bg-b6'], ['夜市', 'cheap', ['saru', 'karasu', 'kata'], 'bg-b3'],
  ['鬼火の谷', 'swift', ['karasu', 'saru', 'sobo'], 'bg-b5'], ['影の都', 'five', ['shiki', 'gissha', 'sobo'], 'bg-b7'], ['白い夜霧', 'low', ['shiki', 'shiki', 'gissha'], 'bg-b8'],
  ['百鬼の辻', 'flood', ['saru', 'shiki', 'karasu', 'gissha'], 'bg-b9'], ['丑三つ', 'nobrush', ['gissha', 'sobo', 'shiki'], 'bg-g2'], ['夜明け前', 'cheap', ['shiki', 'gissha', 'sobo', 'saru'], 'bg-g3'],
];
EXTRA.forEach(([place, rule, mix, bg], i) => STAGES_ALL.push({
  id: 'x-' + (i + 1), ch: 'x', chName: '番外　夜の絵巻', n: i + 1, name: place, place, rule, extra: true,
  ebase: 3000 + i * 450, boss: 8, pace: 1.1, zeni: 400 + i * 40, ki: 8, mix, bg, emul: +(2.6 + i * .35).toFixed(2), heavy: i < 6 ? 'oni' : 'shirooni', kin: 20,
  need: i ? 'x-' + i : '1-48', pigs: [['kin', 1], ['ai', 1], ['shu', 2]][i % 3],
  pre: i === 0 ? ['夜にだけ開く絵巻がある、と墨斎の帳面にあった。', '頁ごとに、ちがう掟が書いてある。', L('コマ', '掟を守らないと、ひらかないんだって。')] : null,
}));
const OLD_ID = { s1: '1-1', s2: '1-2', s3: '1-3' };

// ---------- 裏の滲み: every page, after it is cleared ----------
const URA_ALL = {
  '1-1': ['inu', '裏・月喰い犬', 2600, 45, 1.8, 200, 150], '1-2': ['kata', '裏・井戸の主', 6500, 95, 1.5, 150], '1-3': ['inu', '裏・案山子喰い', 3400, 55, 2, 30, 140],
  '1-4': ['nijimi', '裏・祠の影', 4800, 70, 2.1, 270], '1-5': ['kata', '裏・大太鼓', 7400, 100, 1.6, 20], '1-6': ['kata', '裏・蔵の主', 8600, 115, 1.7, 330],
  '1-7': ['inu', '裏・柿喰い狼', 5200, 80, 2.1, 0, 160], '1-8': ['oni', '裏・墨壺の鬼', 14000, 170, 1.25, 250],
  '2-1': ['saru', '裏・岩猿', 8000, 120, 2, 190], '2-2': ['karasu', '裏・千羽鴉', 6500, 110, 2.4, 230], '2-3': ['saru', '裏・吊り橋の主', 10000, 140, 2, 300],
  '2-4': ['sobo', '裏・滝坊主', 11000, 130, 1.8, 170], '2-5': ['karasu', '裏・灯籠鴉', 9000, 140, 2.5, 50], '2-6': ['kata', '裏・片仁王', 16000, 190, 1.8, 0],
  '2-7': ['sobo', '裏・筆箱坊主', 13000, 160, 1.9, 100], '2-8': ['fudo', '裏・黒不動', 30000, 260, 1.15, 280],
  '3-1': ['shiki', '裏・白い行列', 14000, 180, 2, 200], '3-2': ['shiki', '裏・柳の式', 15000, 190, 2.1, 140], '3-3': ['gissha', '裏・百鬼牛車', 22000, 210, 1.5, 320],
  '3-4': ['shirooni', '裏・門の白鬼', 26000, 240, 1.3, 10], '3-5': ['shiki', '裏・紙鯉', 18000, 200, 2.2, 180], '3-6': ['gissha', '裏・蔵書の車', 24000, 230, 1.6, 260],
  '3-7': ['shirooni', '裏・塔の番', 30000, 270, 1.35, 300], '3-8': ['hakubyo', '裏・白描の影', 42000, 300, 1.2, 220],
  g1: ['nijimi', '裏・朱滝の童', 5200, 80, 2, 0, 90, 'sepia(1) saturate(6) hue-rotate(-25deg)', 'rgba(255,90,40,.95)'],
  g2: ['saru', '裏・蛍喰い', 12000, 150, 2.1, 90], g3: ['shirooni', '裏・月の鬼', 28000, 260, 1.35, 200],
};
const hsl = h => `rgba(${Math.round(128 + 127 * Math.cos(h * Math.PI / 180))},${Math.round(128 + 127 * Math.cos((h - 120) * Math.PI / 180))},${Math.round(128 + 127 * Math.cos((h + 120) * Math.PI / 180))},.95)`;
const URA = {};
for (const [id0, [base, name, hp, atk, s, hue, speed, tint, aura]] of Object.entries(URA_ALL)) {
  const id = KEYS[id0] || id0;
  URA[id] = { base, name, hp, atk, s, speed, tint: tint || `hue-rotate(${hue}deg) saturate(2.2)`, aura: aura || hsl(hue) };
  const b = DEFS[base];
  DEFS['ura_' + id] = Object.assign({}, b, { name, hp, atk, speed: speed || b.speed, s: b.s * s, kb: 2, bounty: 400, fk: base, tint: URA[id].tint, aura: URA[id].aura, ura: 1 });
}

// ---------- お宝 (one per page, from its 裏の滲み) and sets ----------
const T = (n, img, d, f) => ({ n, img, d, f });
const TREASURE = {
  '1-1': T('道祖神の札', 't-s1', '墨のたまる速さ +4%', P => P.ink += .04), '1-2': T('井戸の釣瓶', 't-s2', '全ての兵の体力 +4%', P => P.hp += .04),
  '1-3': T('赤いよだれ掛け', 't-1-3', '出陣時の墨 +40', P => P.startInk += 40), '1-4': T('鎮守の米俵', 't-1-4', '硯楼の体力 +200', P => P.baseHp += 200),
  '1-5': T('祭り太鼓', 't-1-5', '全ての兵の攻撃 +3%', P => P.atk += .03), '1-6': T('鶴の番傘', 't-1-6', '再出撃までの時間 −3%', P => P.cd += .03),
  '1-7': T('吊るし柿', 't-1-7', '滲みを倒した時の墨 +10%', P => P.bounty += .1), '1-8': T('金継ぎの墨壺', 't-s3', '大筆がたまる時間 −8%', P => P.cannonT += .08),
  '2-1': T('松の盆栽', 't-2-1', '全ての兵の体力 +4%', P => P.hp += .04), '2-2': T('木魚', 't-2-2', '墨のたまる速さ +4%', P => P.ink += .04),
  '2-3': T('橋の護符', 't-2-4', '硯楼の体力 +300', P => P.baseHp += 300), '2-4': T('滝龍の鱗', 't-2-5', '全ての兵の攻撃 +3%', P => P.atk += .03),
  '2-5': T('石灯籠', 't-2-7', '出陣時の墨 +60', P => P.startInk += 60), '2-6': T('数珠', 't-2-6', '再出撃までの時間 −3%', P => P.cd += .03),
  '2-7': T('山寺の梵鐘', 't-2-3', '「効果大」の上乗せ +10%', P => P.vs += .1), '2-8': T('不動の小剣', 't-2-8', '大筆がたまる時間 −8%', P => P.cannonT += .08),
  '3-1': T('檜扇', 't-3-1', '全ての兵の体力 +5%', P => P.hp += .05), '3-2': T('牛車の飾り輪', 't-3-2', '墨のたまる速さ +5%', P => P.ink += .05),
  '3-3': T('螺鈿の櫛', 't-3-3', '全ての兵の攻撃 +4%', P => P.atk += .04), '3-4': T('文箱', 't-3-4', '硯楼の体力 +400', P => P.baseHp += 400),
  '3-5': T('琵琶', 't-3-5', '出陣時の墨 +80', P => P.startInk += 80), '3-6': T('白玉の印', 't-3-6', '「効果大」の上乗せ +10%', P => P.vs += .1),
  '3-7': T('烏帽子', 't-3-7', '再出撃までの時間 −4%', P => P.cd += .04), '3-8': T('折れた白筆', 't-3-8', '大筆がたまる時間 −10%', P => P.cannonT += .1),
  g1: T('朱の滝石', 't-g1', '外伝で色が出る率 ×1.5', () => {}), g2: T('蛍の竹筒', 't-g2', '気力の回復 +5%', () => {}), g3: T('月の鏡', 't-g3', '三形への色 −1（2つで進化）', () => {}),
};
{ const t0 = Object.assign({}, TREASURE); for (const k in t0) delete TREASURE[k]; for (const k in t0) TREASURE[KEYS[k] || k] = t0[k]; }
const TSETS0 = [
  { n: 'にじむ村の八宝', need: ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8'], d: '全ての兵の攻撃 +8%・硯楼の体力 +500', f: P => { P.atk += .08; P.baseHp += 500; } },
  { n: '山寺の八宝', need: ['2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7', '2-8'], d: '全ての兵の体力 +10%・墨のたまる速さ +8%', f: P => { P.hp += .1; P.ink += .08; } },
  { n: '白の都の八宝', need: ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8'], d: '全ての兵の攻撃 +10%・大筆の威力 +30%', f: P => { P.atk += .1; P.cannonPow = (P.cannonPow || 0) + .3; } },
  { n: '外伝の三景', need: ['g1', 'g2', 'g3'], d: '出陣時の墨 +150・再出撃 −5%', f: P => { P.startInk += 150; P.cd += .05; } },
];
const TSETS = TSETS0.map(t => Object.assign(t, { need: t.need.map(k => KEYS[k] || k) }));

// ---------- 連携 additions ----------
const MORE_COMBOS = [
  { n: '猫と犬', u: ['neko', 'fude'], d: '獣への効果大 +30%', f: P => P.vs += .3 },
  { n: '押し相撲', u: ['sumo', 'tate'], d: '全ての兵の体力 +8%', f: P => P.hp += .08 },
  { n: '夜祭り', u: ['chochin', 'ougi'], d: '出陣時の墨 +120', f: P => P.startInk += 120 },
  { n: '化け比べ', u: ['tanuki', 'kyubi'], d: '全ての兵の攻撃 +12%', f: P => P.atk += .12 },
  { n: '山の守り', u: ['tengu', 'taka'], d: '再出撃までの時間 −12%', f: P => P.cd += .12 },
  { n: '百鬼夜行', u: ['kyubi', 'shuten'], d: '全ての兵の攻撃 +15%', f: P => P.atk += .15 },
  { n: '花鳥風月', u: ['sakura', 'suzaku', 'fujin'], d: '墨のたまる速さ +20%', f: P => P.ink += .2 },
  { n: '四季', u: ['sakura', 'yuki'], d: '大筆がたまる時間 −25%', f: P => P.cannonT += .25 },
  { n: '朱の陣', u: ['musha', 'kami', 'fude'], d: '硯楼の体力 +800', f: P => P.baseHp += 800 },
];

// ---------- 絵巻くじ: four series ----------
const MORE_BANNERS = [
  { id: 'hyakki', name: '百鬼の絵巻', feat: ['kyubi', 'shuten'], img: 'banner-hyakki', until: '常設', d: '九尾の姫と鬼の子。白い滲みと硬い滲みをまとめて焼き払う。' },
  { id: 'shiki', name: '四季の絵巻', feat: ['sakura', 'yuki'], img: 'banner-shiki', until: '常設', d: '花と雪の神筆。止めて、凍らせて、味方を癒やす。' },
];

// ---------- 図鑑の物語: allies (一形 / 二形 / 三形) ----------
const LORE = {
  kami: ['コマが最初に描いた紙の子。半紙一枚で、すぐ描ける。', '紙を重ねた鎧で、少しだけ胸を張るようになった。', '千羽の鶴を背負う武者。一羽ずつ、コマが折った。'],
  fude: ['鍬をかついだ村の百姓。獣が畑を荒らすのを許さない。', '鍬を筆に持ち替え、足軽になった。にらめば獣も止まる。', '墨染の衣の剣豪。ひと太刀で落款を刻む。'],
  tate: ['鍋蓋ひとつで村を守る婆さま。重いが、倒れない。', '鍋蓋を硯に替えた。硬い滲みも跳ね返す。', '名硯「端渓」を背負う守り手。もう誰も通さない。'],
  yari: ['釣り竿で獣を追い払う漁師。長い柄はお手のもの。', '竿を長柄の槍に描き替えた。獣を寄せつけない。', '槍に青い龍が宿った。獣はその影に震える。'],
  yumi: ['山の猟師の娘。古い弓で、濃い滲みもはじく。', '師匠に習い、墨の矢を放つ弓絵師になった。', '天まで届く弓。矢は雲を割って落ちてくる。'],
  byobu: ['戸板を担いだ大工。とにかく倒れない。', '戸板を屏風に張り替えた衛士。光で滲みがひるむ。', '六曲一双の屏風が、城のようにそびえる。'],
  daihitsu: ['寺の掃除をする小僧。箒のひと掃きで滲みを払う。', '箒が大筆に化けた。ひとふりで辺りが白くなる。', '一筆で山を描いたという大僧正。墨の重さが違う。'],
  neko: ['路地の野良猫。犬の滲みが大きらい。', 'しっぽが二本に分かれ、猫又描きになった。', '闇に光る金の目の化け猫。犬の滲みは近づけない。'],
  sumo: ['米俵を担いで運ぶ力持ち。押して押して押しまくる。', '墨のまわしを締め、力士になった。', '横綱墨山。四股ひとつで地面が揺れる。'],
  chochin: ['夜道の灯り番をする子。火の玉で白い紙を燃やす。', '祭りの提灯持ち。ひときわ明るく燃える。', '提灯そのものが化けた。百の灯で白を焼く。'],
  kaeru: ['池の蛙。足が速く、すぐ前線へ跳ねていく。', '古い戯画の筆を借りて、蛙絵師になった。', '蝦蟇の仙人。煙をひと吹きすれば、跳ぶのはもっと速い。'],
  ema: ['神社の掃除をする娘。絵馬の馬に守られている。', '絵馬の巫女。千枚の願いを背負う。', '願いがそろい、神馬が本当に走り出した。'],
  ougi: ['大道芸の子。扇の風でどの滲みも止める。', '扇舞の舞い手に。舞がいっそう華やかに。', '天女と並んで舞う。風は天から吹きおろす。'],
  tanuki: ['化け上手の子狸。打たれても笑っている。', '狸絵師。腹鼓で仲間を元気づける。', '分福の大狸。茶釜も城も、なんにでも化ける。'],
  taka: ['鷹を放つ鷹匠。遠くの獣を仕留める。', '大鷹を従える大鷹匠。', '鷹の翼を背に負う将。空から獣を射すくめる。'],
  onigawara: ['屋根を守る鬼瓦が、兵になった。', '金鯱を戴いた鬼瓦。いっそう硬い。', '大屋根ごと動き出した鬼。何も通さない。'],
  ryu: ['古い天井画から出てきた龍の子、墨龍丸。', '龍に乗る子。遠くまで墨を吐く。', '雲を呼ぶ龍。ひと吐きで戦場が黒く染まる。'],
  suzaku: ['南を守る朱雀の姫。炎で濃い滲みを焼く。', '炎の翼が生えた。', '鳳凰となって舞い上がる。炎は消えない。'],
  fujin: ['風袋を抱える風神描き。突風でまとめてふっとばす。', '雲に乗った風神。風はさらに強い。', '屏風に描かれた風神そのもの。ひと吹きで陣が飛ぶ。'],
  raijin: ['太鼓を背負う雷神描き。しびれる雷を落とす。', '雷鼓を打ち鳴らす神。', '雷獣に姿を変えた。落雷は止まない。'],
  tengu: ['山に住む烏天狗。羽うちわで獣を払う。', '大天狗。山ひとつを風で守る。', '天狗の王。その羽ばたきに、獣はひれ伏す。'],
  musha: ['朱鎧の若武者。白い紙を切り裂く。', '赤備えの将となり、兵を率いる。', '朱漆の騎馬大将。駆ければ白が割れる。'],
  kyubi: ['九本のしっぽの狐の姫。狐火で白を焼く。', '金毛の妃。狐火は黄金に燃える。', '白面九尾。千年を生きた妖狐の本性。'],
  shuten: ['鬼の子、酒呑丸。鉄の棒で硬いものを砕く。', '大江山の若鬼。力がみなぎる。', '酒呑童子。鬼の頭領が、コマに味方した。'],
  sakura: ['桜の姫。花吹雪で仲間を癒やす。', '八重桜の姫。花は幾重にも咲く。', '千年桜そのもの。散っても、また咲く。'],
  yuki: ['雪の舞い手。吹雪で滲みを凍らせる。', '雪女。息ひとつで辺りが凍る。', '六花の女王。雪の結晶が戦場を覆う。'],
};
// 敵図鑑: what each 滲み ate, and the painting it was
const FOE_LORE = {
  nijimi: ['子どもの落書き', '墨壺からこぼれた、いちばん小さな滲み。もとは、村の子どもが描いた人の絵。'],
  inu: ['番犬の絵', '庄屋の家の、ふすまの番犬。喰われても、まだ走るのが好き。'],
  kata: ['石垣の絵', '城の石垣の絵を喰った滲み。重くて硬い。'],
  oni: ['村の守り神の絵', '村を守っていた鬼神の絵。いまは、守っていたものを壊している。'],
  karasu: ['寺の襖の鴉', '寺の襖に描かれた鴉の群れ。一羽喰われると、隣の一羽も喰われる。'],
  saru: ['戯画の猿', '戯画の猿。蛙の兵を見ると、なぜか少しうれしそうにする。'],
  sobo: ['掛け軸の高僧', '高僧の掛け軸を喰った滲み。お経を唱えるほど、滲みが濃くなる。'],
  fudo: ['山寺の不動明王', '山寺の本尊の絵。墨斎が最後に描き直そうとして、間に合わなかった。'],
  shiki: ['白描の式神', '滲みではない。白描が切り抜いた、色のない紙の兵。'],
  gissha: ['都の牛車行列', '祭りの行列の絵から、色だけ抜かれた牛車。乗る人はもういない。'],
  shirooni: ['羅城門の鬼', '都の門を守った鬼の絵。白く塗られて、白描の番人にされた。'],
  hakubyo: ['（白描は何も喰っていない）', '墨斎の兄弟子。妹弟子が滲みに喰われた日から、色を描くのをやめた。'],
};
// story speakers
const SPEAKER_IMG = { コマ: null, 墨斎: 'f-bokusai', 白描: 'f-hakubyo' };

// ---------- コマの着せ替え (one at a time, small effects, rarity) ----------
// how: start | rank:N | zukan:N | sets:N | kin:N (any 金箔) | shop:YEN (bought in the shop)
const KRAR = { N: { n: '並', c: '#8a7a60' }, R: { n: '良', c: '#5f86a8' }, SR: { n: '名', c: '#c99a2a' }, UR: { n: '神', c: '#d0402a' } };
const COSTUMES = [
  { id: 'koma', n: 'いつもの着物', rar: 'N', how: 'start', d: '効果なし' },
  { id: 'koma-samue', n: '作務衣', rar: 'N', how: 'rank:4', d: '効果なし' },
  { id: 'koma-tabi', n: '旅装束', rar: 'R', how: 'zukan:15', d: '気力の回復 +5%', f: P => P.kiRegen += .05 },
  { id: 'koma-yuki', n: '雪の羽織', rar: 'R', how: 'treasure:8', d: '硯楼の体力 +150', f: P => P.baseHp += 150 },
  { id: 'koma-matsuri', n: '祭り浴衣', rar: 'SR', how: 'kin:600', d: '出陣時の墨 +50', f: P => P.startInk += 50 },
  { id: 'koma-miko', n: '巫女装束', rar: 'SR', how: 'kin:600', d: '大筆がたまる時間 −4%', f: P => P.cannonT += .04 },
  { id: 'koma-tennyo', n: '天女の羽衣', rar: 'UR', how: 'shop:480', limited: '期間限定 ・ 12月31日まで', d: '大筆がたまる時間 −5%・大筆が金色の羽衣に', f: P => { P.cannonT += .05; P.cannonGold = true; } },
];

// ---------- 絵師ランク ----------
const RANK_XP = r => 80 + r * 40;           // xp to go from rank r to r+1
const rankKiMax = r => 60 + (r - 1);         // 気力の上限
const rankCannon = r => (r - 1) * .03;       // 大筆の威力
const HAYA_DAILY = 2, HAYA_FIRST = 1, HAYA_PACK = { n: 5, kin: 30 };

// ---------- rarity: rares are a little stronger, not broken — and visibly bigger ----------
const RAR_TUNE = { R: { p: .95, s: 1.04 }, SR: { p: .82, s: 1.14 }, UR: { p: .7, s: 1.3 } };
for (const k of ROSTER) {
  const d = DEFS[k], t = d.rar ? RAR_TUNE[d.rar] : { p: 1, s: d.star >= 3 ? 1.05 : .94 };
  d.hp = Math.round(d.hp * t.p); d.atk = Math.round(d.atk * t.p); d.s *= t.s;
}

// ---------- コマの筆技: what her rank actually changes (pick one 大筆 technique) ----------
const WAZA = [
  { id: 'ichi', n: '一文字', rank: 1, d: '横一文字に払う。当たった滲みを押し返す。' },
  { id: 'uzu', n: '渦筆', rank: 3, d: '払った滲みを3秒止める。押し返しはしない。' },
  { id: 'ame', n: '墨の雨', rank: 6, d: '戦場のすべての滲みに、少し弱い一撃。' },
  { id: 'shu', n: '朱一閃', rank: 10, d: '大きな滲みに2倍。ふつうの滲みにも1.3倍。' },
];
const RANK_GIFTS = [[2, '気力の上限 +1・大筆の威力 +3%（毎ランク）'], [3, '筆技「渦筆」'], [4, '着せ替え「作務衣」'], [6, '筆技「墨の雨」'], [10, '筆技「朱一閃」']];
