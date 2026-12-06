// 第四轮返工自检：node tools/selfcheck.js
// 对 ferriswheel / robot 按验收标准算数值，并打印点阵（helicopter 只是原样打印一遍，本轮不动它）
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'models.js'));
const byId = Object.fromEntries(window.LEGO_MODELS.map(m => [m.id, m]));
const cellsOf = (m) => {                                   // 每个被占的格子 -> 零件
  const c = new Map();
  for (const b of m.bricks) for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) for (let z = 0; z < b.d; z++) c.set((b.x + x) + ',' + (b.y + y) + ',' + (b.z + z), b);
  return c;
};
const glyph = (b) => !b ? '.' : b.shape === 'round' ? (b.h === 1 ? 'O' : '0') : b.shape === 'window' ? 'W' : b.shape === 'slope' ? 'S' : b.h === 1 ? '-' : '#';
const pad = (n) => String(n).padStart(2);
function grid(m, pick) {                                   // pick(x,y,z) -> 这一格画不画；按 x-y 打印，同一 (x,y) 多层时取最后一个零件
  const cells = cellsOf(m), keys = [...cells.keys()].filter(k => pick(+k.split(',')[0], +k.split(',')[1], +k.split(',')[2]));
  const xs = keys.map(k => +k.split(',')[0]), ys = keys.map(k => +k.split(',')[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const rows = [];
  for (let y = maxy; y >= miny; y--) {
    let row = pad(y) + ' ';
    for (let x = minx; x <= maxx; x++) row += glyph(keys.filter(k => +k.split(',')[0] === x && +k.split(',')[1] === y).map(k => cells.get(k)).pop());
    rows.push(row);
  }
  rows.push('   ' + Array.from({ length: maxx - minx + 1 }, (_, i) => { const x = minx + i; return x === 0 ? '0' : Math.abs(x) % 10; }).join(''));
  return { text: rows.join('\n'), minx, maxx, miny, maxy };
}
function ferriswheel() {
  const m = byId.ferriswheel;
  if (!m) { console.log('=== ferriswheel === (已从模型库移除，跳过)'); return; }
  const cells = cellsOf(m);
  const z0 = [...cells.entries()].filter(([k]) => +k.split(',')[2] === 0);
  const zs = new Set(m.bricks.flatMap(b => Array.from({ length: b.d }, (_, i) => b.z + i)));
  const zsOfWheel = new Set(z0.map(([k]) => +k.split(',')[2]));
  // 圆环 = z=0 层上的红色圆板（模型里圆环统一用 RED roundplate）
  const ring = z0.filter(([, b]) => b.shape === 'round' && b.h === 1 && b.ci === 0);
  const ringKeys = new Set(ring.map(([k]) => k));
  const dists = ring.map(([k]) => { const [x, y] = k.split(',').map(Number); return Math.hypot(x, y - 12); });
  // 圆环 4 连通？
  const seen = new Set(); let comps = 0;
  for (const k of ringKeys) { if (seen.has(k)) continue; comps++; const st = [k]; seen.add(k); while (st.length) { const p = st.pop().split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = (p[0] + dx) + ',' + (p[1] + dy) + ',' + p[2]; if (ringKeys.has(kk) && !seen.has(kk)) { seen.add(kk); st.push(kk); } } } }
  // 四个象限（圆心半径 <5、不在辐条轴上、不在环上）必须为空
  const intruders = z0.map(([k]) => k).filter(k => !ringKeys.has(k)).filter(k => { const [x, y] = k.split(',').map(Number); const d = Math.hypot(x, y - 12); return d < 5 && x !== 0 && y !== 12; });
  const spokesH = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].every(x => cells.has(x + ',12,0'));
  const spokesV = [7, 8, 9, 10, 11, 13, 14].every(y => cells.has('0,' + y + ',0'));
  const g = grid(m, (x, y, z) => z === 0);
  const spanX = g.maxx - g.minx + 1;
  console.log('=== ferriswheel ===');
  console.log('轮子所在 z 层: ' + [...zsOfWheel].join(',') + '（要求只占 1 层）;  支架/轮轴所在 z 层: ' + [...zs].filter(z => !zsOfWheel.has(z)).join(',') + '（要求两侧各 1 层）');
  console.log('圆环格数: ' + ring.length + '（到圆心距离 ' + Math.min(...dists).toFixed(2) + '~' + Math.max(...dists).toFixed(2) + '）  圆环连通分量: ' + comps + '（要求 1）');
  console.log('轮内（半径<5，辐条轴以外）多余格子: ' + intruders.length + (intruders.length ? '  ' + intruders.join(' ') : '') + '（要求 0）');
  console.log('十字辐条完整: ' + (spokesH && spokesV) + '（横 x=±1..5、竖 y=7..11/13..14）');
  console.log('z=0 层 x 跨度: ' + spanX + '（要求 ≥13）');
  console.log('--- 轮面 z=0 这一层的 x-y 点阵（O 圆板  - 薄板  # 砖）---');
  console.log(g.text);
}
function robot() {
  const m = byId.robot, cells = cellsOf(m);
  const g = grid(m, () => true);
  const spanX = g.maxx - g.minx + 1;
  // 两条腿之间的缝：y=1..7 每层，身体 x 范围 (minx+1 .. maxx-1) 内连续为空的列数
  const gaps = [];
  for (let y = 1; y <= 7; y++) { let run = 0, best = 0; for (let x = g.minx; x <= g.maxx; x++) { const empty = ![0, 1, 2].some(z => cells.has(x + ',' + y + ',' + z)); if (empty) { run++; best = Math.max(best, run); } else run = 0; } gaps.push(best); }
  const centerCol = Math.round((g.minx + g.maxx) / 2);
  const centerEmpty = [1, 2, 3, 4, 5, 6, 7].every(y => ![0, 1, 2].some(z => cells.has(centerCol + ',' + y + ',' + z)));
  const headTop = Math.max(...m.bricks.filter(b => b.y >= 14).map(b => b.y + b.h));
  console.log('=== robot ===');
  console.log('x 跨度: ' + spanX + '（' + g.minx + '..' + g.maxx + '，要求 ≥7，含两条手臂）');
  console.log('y=1..7 每层两腿间空缝宽度: ' + gaps.join(',') + '（要求 ≥1）;  中线 x=' + centerCol + ' 在 y=1..7 全空: ' + centerEmpty);
  console.log('头顶: y=' + headTop + ' 板（头在 y≥14）');
  console.log('--- x-y 点阵（所有 z 层叠在一起；W 窗户眼睛  O 圆板手/胸口）---');
  console.log(g.text);
}
ferriswheel(); robot();
