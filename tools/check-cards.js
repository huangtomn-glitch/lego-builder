// 检查 cards.js 的题库：node tools/check-cards.js
// 1) 每个物品恰好 3 条特征，且不重复  2) 特征都有图标和中文说法  3) 每个物品都有大图
// 4) 每类 6 个  5) 没有两个物品的特征组合完全相同  6) 每题都能凑出 3 个同类选项
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'cards.js'), 'utf8'), sandbox, { filename: 'cards.js' });
const D = sandbox.window.LEGO_CARDS_DATA;

let bad = 0;
const fail = (m) => { console.log('✗ ' + m); bad++; };
const ok = (m) => console.log('✓ ' + m);

const ICONS = D.ICONS, ART = D.ART, FEATS = D.FEATS, ITEMS = D.ITEMS;

if (ITEMS.length !== 24) fail('物品数量 = ' + ITEMS.length + '，应为 24');

const cats = {};
for (const it of ITEMS) {
  cats[it.cat] = (cats[it.cat] || 0) + 1;
  if (!D.CATS[it.cat]) fail(it.id + ' 的分类 ' + it.cat + ' 没在 CATS 里');
  if (!it.grp) fail(it.id + ' 没有外形分组 grp（出题时用来避开长得像的干扰项）');
  if (!it.props || !it.props.length) fail(it.id + ' 没有真实属性表 props');
  for (const f of it.feats || []) if (it.props && !it.props.includes(f)) fail(it.id + ' 的线索 ' + f + ' 不在它自己的真实属性表里');
  if (!ART[it.id]) fail(it.id + ' 没有大图');
  if (!it.zh || !it.en) fail(it.id + ' 缺中文名或英文名');
  if (!it.feats || it.feats.length !== 3) fail(it.id + ' 的特征不是 3 条');
  if (new Set(it.feats).size !== (it.feats || []).length) fail(it.id + ' 的特征有重复');
  for (const f of it.feats || []) {
    if (!ICONS[f]) fail(it.id + ' 的特征 ' + f + ' 没有图标');
    if (!FEATS[f]) fail(it.id + ' 的特征 ' + f + ' 没有说法');
    else if (!FEATS[f][0] || !FEATS[f][1]) fail('特征 ' + f + ' 缺中文或英文说法');
  }
  // 特征必须来自不同维度：至少两条不是形状/颜色
  const shapeish = (it.feats || []).filter(f => ['round', 'long', 'red', 'yellow', 'green', 'orange', 'white'].includes(f)).length;
  if (shapeish > 2) fail(it.id + ' 有 ' + shapeish + ' 条形状/颜色特征，太单调');
}
for (const [c, n] of Object.entries(cats)) if (n !== 6) fail('分类 ' + c + ' 有 ' + n + ' 个，应为 6');
if (Object.keys(cats).length !== 4) fail('分类数 = ' + Object.keys(cats).length + '，应为 4');

// 特征组合唯一
const seen = {};
for (const it of ITEMS) {
  const k = it.feats.slice().sort().join('|');
  if (seen[k]) fail(it.id + ' 和 ' + seen[k] + ' 的特征组合完全相同');
  seen[k] = it.id;
}

// 每题能否凑出 2 个同类干扰项
for (const it of ITEMS) {
  const pool = ITEMS.filter(x => x.cat === it.cat && x.id !== it.id);
  if (pool.length < 2) fail(it.id + ' 同类干扰项不足 2 个');
}

// 同一类里任意两个物品最多只能共用 1 条特征：
// 共用 2 条 = 这道题有两个选项都对得上（火车和公交车都说"会叫""有轮子"那种）
for (const cat of Object.keys(cats)) {
  const g = ITEMS.filter(i => i.cat === cat);
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    const sh = g[i].feats.filter(f => g[j].feats.includes(f));
    if (sh.length >= 2) fail(g[i].zh + ' 和 ' + g[j].zh + ' 在同一条题里都说得通（共用 ' + sh.join('、') + '）');
  }
}

// 出题规则（和 pickOptions 一致）：干扰项的"真实属性表"里不能出现任何一条线索。
// 这里验证每个物品都能凑出 2 个这样的干扰项，否则那道题一定有第二个"也对"的选项。
for (const it of ITEMS) {
  const clean = ITEMS.filter(x => x.id !== it.id && !x.props.some(p => it.feats.includes(p)));
  if (clean.length < 2) fail(it.zh + ' 只有 ' + clean.length + ' 个"一条线索都碰不到"的干扰项（需要 2 个）');
  const sameCat = clean.filter(x => x.cat === it.cat).length;
  if (sameCat < 2) console.log('… ' + it.zh + ' 同类的干净干扰项只有 ' + sameCat + ' 个，出题时会从别的类补一个');
}

// 未用到的图标（不算错，提醒一下）
const used = new Set(ITEMS.flatMap(i => i.feats));
const unused = Object.keys(ICONS).filter(k => !used.has(k));
if (unused.length) console.log('… 没被用到的图标: ' + unused.join(', '));

if (bad) { console.log('\n' + bad + ' 个问题'); process.exit(1); }
ok(ITEMS.length + ' 个物品 / ' + Object.keys(ICONS).length + ' 个特征图标 / ' + Object.keys(ART).length + ' 张物品图，全部通过');
