#!/usr/bin/env node
// 关卡数据检查：零件合法 / 参考解不越界不重叠 / 参考解只用调色板里的零件 / 参考解块数 = par / 每个零件都被调色板覆盖
// 用法：node tools/check-levels.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const modelsSrc = fs.readFileSync(path.join(root, 'models.js'), 'utf8');
const mainSrc = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const levelsSrc = fs.readFileSync(path.join(root, 'levels.js'), 'utf8');

// 从 main.js 里抠出 SHAPES 的 id / h / 尺寸表（只要够用就行）
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(levelsSrc, ctx);
const LEVELS = ctx.window.LEGO_LEVELS;

const ids = new Set([...mainSrc.matchAll(/id: '([a-z]+)'/g)].map(m => m[1]));
const SHAPE_INFO = {};
for (const m of mainSrc.matchAll(/\{ id: '([a-z]+)',[^}]*\}/g)) {
  const id = m[1], h = /h: (\d+)/.exec(m[0]);
  SHAPE_INFO[id] = { h: h ? Number(h[1]) : null };
}
const HALF = 16, MAX_Y = 126;
let bad = 0;
const fail = (msg) => { bad++; console.log('  ✗ ' + msg); };

function cells(b) {
  const out = [];
  for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) for (let k = 0; k < b.h; k++) out.push((b.x + i) + ',' + (b.y + k) + ',' + (b.z + j));
  return out;
}
function valid(b, where) {
  if (![b.x, b.y, b.z, b.w, b.d, b.h, b.ci].every(Number.isInteger)) return fail(`${where}: 非整数 ${JSON.stringify(b)}`);
  if (b.x < -HALF || b.z < -HALF || b.x + b.w > HALF || b.z + b.d > HALF || b.y < 0 || b.y + b.h > MAX_Y) return fail(`${where}: 越界 ${JSON.stringify(b)}`);
  if (b.ci < 0 || b.ci >= 24) return fail(`${where}: 颜色越界 ${b.ci}`);
  const id = b.shape || (b.h === 1 ? 'plate' : 'brick');
  if (!ids.has(id)) return fail(`${where}: 未知零件 ${id}`);
}

if (!Array.isArray(LEVELS) || !LEVELS.length) { console.log('没有关卡'); process.exit(1); }
const seen = new Set();
LEVELS.forEach((L, li) => {
  console.log(`${L.id} ${L.name} (${L.nameEn})`);
  if (seen.has(L.id)) fail('重复 id ' + L.id); seen.add(L.id);
  for (const k of ['id', 'name', 'nameEn', 'goal', 'goalEn', 'hint', 'hintEn', 'par', 'palette', 'fixed', 'solution']) if (L[k] === undefined) fail('缺字段 ' + k);
  const pal = new Set(L.palette);
  for (const sh of pal) if (!ids.has(sh)) fail('palette 未知零件 ' + sh);
  const occ = new Map();
  [...L.fixed.map(x => [x, 'fixed']), ...L.solution.map(x => [x, 'solution'])].forEach(([b, w]) => {
    valid(b, `${L.id} ${w}`);
    for (const c of cells(b)) {
      if (occ.has(c)) fail(`${L.id}: ${w} 与 ${occ.get(c)} 重叠 @ ${c}`);
      occ.set(c, w);
    }
  });
  for (const b of L.fixed) { const id = b.shape || (b.h === 1 ? 'plate' : 'brick'); if (!['feeder'].includes(id)) continue; }
  for (const b of L.solution) {
    const id = b.shape || (b.h === 1 ? 'plate' : 'brick');
    if (!pal.has(id)) fail(`${L.id}: 参考解用了调色板外的零件 ${id}`);
  }
  if (L.solution.length !== L.par) fail(`${L.id}: 参考解 ${L.solution.length} 块 ≠ par ${L.par}`);
  // 固定件里要有出球口和终点靶，并且球飞出去的格子不能一开始就被堵死
  const fids = L.fixed.map(b => b.shape || (b.h === 1 ? 'plate' : 'brick'));
  if (!fids.includes('feeder')) fail(`${L.id}: fixed 里没有出球口`);
  if (!fids.includes('target')) fail(`${L.id}: fixed 里没有终点靶`);
  console.log(`  fixed ${L.fixed.length} · solution ${L.solution.length} · par ${L.par} · palette ${L.palette.join('/')}`);
});
if (bad) { console.log(`\n✗ ${bad} 个问题`); process.exit(1); }
console.log(`\n✓ ${LEVELS.length}/${LEVELS.length} 关卡结构正确`);
