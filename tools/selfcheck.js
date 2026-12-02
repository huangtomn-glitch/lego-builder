// 第三轮返工自检：node tools/selfcheck.js
// 对 ferriswheel / helicopter / robot 分别计算验收标准里的数值，并打印 x-y 点阵
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'models.js'));
const byId = Object.fromEntries(window.LEGO_MODELS.map(m => [m.id, m]));
const cellsOf = (m) => {                                   // 每个被占的格子 -> 零件
  const c = new Map();
  for (const b of m.bricks) for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) for (let z = 0; z < b.d; z++) c.set((b.x + x) + ',' + (b.y + y) + ',' + (b.z + z), b);
  return c;
};
const range = (a, b) => { const o = []; for (let i = a; i < b; i++) o.push(i); return o; };
function printZ(m, z) {                                       // 只看某一 z 层的 x-y 点阵
  const cells = cellsOf(m);
  const keys = [...cells.keys()].filter(k => +k.split(',')[2] === z);
  const xs = keys.map(k => +k.split(',')[0]), ys = keys.map(k => +k.split(',')[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const pad = String(maxy).length, rows = [];
  for (let y = maxy; y >= miny; y--) {
    let row = String(y).padStart(pad) + ' ';
    for (let x = minx; x <= maxx; x++) { const b = cells.get(x + ',' + y + ',' + z); row += b ? (b.shape === 'round' ? 'O' : b.shape === 'window' ? 'W' : b.shape === 'slope' ? 'S' : b.h === 1 ? '-' : '#') : '.'; }
    rows.push(row);
  }
  return rows.join('\n');
}
function printXY(m) {                                        // 把所有 z 层投到 x-y 平面上
  const cells = cellsOf(m);
  const keys = [...cells.keys()];
  const xs = keys.map(k => +k.split(',')[0]), ys = keys.map(k => +k.split(',')[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const pad = String(maxy).length, rows = [];
  for (let y = maxy; y >= miny; y--) {
    let row = String(y).padStart(pad) + ' ';
    for (let x = minx; x <= maxx; x++) {
      const stack = keys.filter(k => +k.split(',')[0] === x && +k.split(',')[1] === y).map(k => cells.get(k));
      const b = stack.find(s => s.shape === 'window') || stack.find(s => s.shape === 'round') || stack[0];
      row += b ? (b.shape === 'round' ? 'O' : b.shape === 'window' ? 'W' : b.shape === 'slope' ? 'S' : b.h === 1 ? '-' : '#') : '.';
    }
    rows.push(row);
  }
  return rows.join('\n');
}
function ferriswheel() {
  const m = byId.ferriswheel, cells = cellsOf(m);
  const zs = m.bricks.map(b => b.z);
  const zwheel = zs.filter(z => z === zs.min).length; // placeholder
  // 轮面所在的 z：取圆件最多的那层
  const countByZ = new Map();
  for (const [k, b] of cells) if (b.shape === 'round') countByZ.set(+k.split(',')[2], (countByZ.get(+k.split(',')[2]) || 0) + 1);
  const Z = [...countByZ.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const inPlane = [...cells.entries()].filter(([k]) => +k.split(',')[2] === Z);
  const cx = 0, cy = 12;                                     // center() 后轮心 x/z 被挪动，按圆件重心重新找
  // 找轮毂：z=Z 层里 y≈12 的圆板
  const hub = inPlane.find(([k, b]) => b.shape === 'round' && b.h === 1 && b.ci === 9);
  const CX = +hub[0].split(',')[0], CY = +hub[0].split(',')[1];
  const dist = (x, y) => Math.hypot(x - CX, y - CY);
  const isSpoke = (x, y) => (y === CY && Math.abs(x - CX) <= 3) || (x === CX && Math.abs(y - CY) <= 3);
  // 圆环格数：z=Z 层、到圆心距离在 5.5..6.5 之间的格子
  const ring = new Set(inPlane.map(([k]) => k).filter(k => { const [x, y] = k.split(',').map(Number); return dist(x, y) >= 5.5 && dist(x, y) <= 6.5; }));
  const inner = inPlane.filter(([k]) => { const [x, y] = k.split(',').map(Number); return dist(x, y) <= 3 && !isSpoke(x, y) && !(x === CX && y === CY); });
  const xs = inPlane.map(([k]) => +k.split(',')[0]);
  const ys = inPlane.map(([k]) => +k.split(',')[1]);
  console.log('=== ferriswheel（轮面 z=' + Z + '，圆心 (' + CX + ',' + CY + ')）===');
  console.log('圆环格数(距圆心 5.5~6.5): ' + ring.size + '（要求 ≥24）');
  console.log('圆心半径 ≤3 内除轮毂/辐条外的格子数: ' + inner.length + (inner.length ? '  ' + inner.map(e => e[0]).join(' ') : '') + '（要求 0）');
  console.log('x 方向跨度: ' + (Math.max(...xs) - Math.min(...xs) + 1) + '（要求 ≥12）');
  const otherZ = [...countByZ.entries()].filter(([z]) => z !== Z).map(([z, n]) => 'z' + z + ':' + n + '块(轮轴)');
  console.log('轮面圆件所在 z 层: ' + Z + '（轮子本体只占这 1 层；' + otherZ.join(' ') + '）');
  console.log('--- 轮面 z=' + Z + ' 这一层的 x-y 点阵 ---');
  console.log(printZ(m, Z));
}
function helicopter() {
  const m = byId.helicopter, cells = cellsOf(m);
  const xs = m.bricks.map(b => [b.x, b.x + b.w - 1]), zs = m.bricks.map(b => [b.z, b.z + b.d - 1]);
  const spanX = Math.max(...xs.map(v => v[1])) - Math.min(...xs.map(v => v[0])) + 1;
  const spanZ = Math.max(...zs.map(v => v[1])) - Math.min(...zs.map(v => v[0])) + 1;
  const top = Math.max(...m.bricks.map(b => b.y + b.h));
  const ground = [...cells.values()].filter(b => b.y === 0);
  const groundRows = new Set(ground.map(b => b.z));
  const colors = {}; for (const b of m.bricks) colors[b.ci] = (colors[b.ci] || 0) + 1;
  console.log('=== helicopter ===');
  console.log('x 方向跨度: ' + spanX + '（要求 ≥18）');
  console.log('z 方向跨度: ' + spanZ + '（要求 ≥6）');
  console.log('最高点: y=' + top + ' 板（要求 ≥12）');
  console.log('y=0 层长条所在的 z: ' + [...groundRows].join(',') + '（要求 2 条不同 z）  每条长度: ' + ground.map(b => b.w + 'x' + b.d).join(' '));
  console.log('颜色分布(索引:件数): ' + JSON.stringify(colors));
  console.log(printXY(m));
}
function robot() {
  const m = byId.robot, cells = cellsOf(m);
  const xs = m.bricks.map(b => [b.x, b.x + b.w - 1]);
  const spanX = Math.max(...xs.map(v => v[1])) - Math.min(...xs.map(v => v[0])) + 1;
  const minX = Math.min(...xs.map(v => v[0])), maxX = Math.max(...xs.map(v => v[1]));
  // 找身体 x 范围：y=8..13 之间出现最多的 x
  const bodyX = new Map();
  for (const [k] of cells) { const [x, y] = k.split(',').map(Number); if (y >= 8 && y <= 13) bodyX.set(x, (bodyX.get(x) || 0) + 1); }
  const bx = [...bodyX.keys()].sort((a, b) => a - b);
  const gapCols = [];
  for (let y = 0; y <= 7; y++) {
    const row = bx.map(x => cells.has(x + ',' + y + ',0') || cells.has(x + ',' + y + ',1') || cells.has(x + ',' + y + ',2') || cells.has(x + ',' + y + ',3'));
    // 中间缝：身体 x 范围内连续为空的列
    let run = 0, best = 0; for (const v of row) { if (!v) { run++; best = Math.max(best, run); } else run = 0; }
    gapCols.push(best);
  }
  const headTop = Math.max(...m.bricks.filter(b => b.y >= 14).map(b => b.y + b.h));
  const headMinX = Math.min(...m.bricks.filter(b => b.y >= 14).map(b => b.x)), headMaxX = Math.max(...m.bricks.filter(b => b.y >= 14).map(b => b.x + b.w - 1));
  console.log('=== robot ===');
  console.log('x 方向跨度: ' + spanX + '（' + minX + '..' + maxX + '，要求 ≥6）');
  console.log('身体 x 范围: ' + bx[0] + '..' + bx[bx.length - 1] + '；y=0..7 每层中间空缝宽度: ' + gapCols.join(','));
  console.log('头顶: y=' + headTop + ' 板（头在 y≥14）；头 x 范围 ' + headMinX + '..' + headMaxX);
  console.log(printXY(m));
}
ferriswheel(); helicopter(); robot();
