// 把模型坐标投成 x-y 点阵打印出来，方便肉眼检查轮廓：node tools/print-model.js ferriswheel helicopter robot
// 每个格子画一个字符：# 普通砖/板  O 圆件  W 窗户  S 斜面  / 其他形状；. 空
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'models.js'));
const ids = process.argv.slice(2);
const models = window.LEGO_MODELS.filter(m => !ids.length || ids.includes(m.id));
for (const m of models) {
  const cells = new Map();
  const key = (x, y) => x + ',' + y;
  for (const b of m.bricks) for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) {
    const k = key(b.x + x, b.y + y);
    const ch = b.shape === 'round' ? 'O' : b.shape === 'window' ? 'W' : b.shape === 'slope' ? 'S' : b.shape ? '/' : '#';
    if (!cells.has(k) || ch !== '#') cells.set(k, ch);
  }
  const xs = [...cells.keys()].map(k => +k.split(',')[0]), ys = [...cells.keys()].map(k => +k.split(',')[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const zs = m.bricks.flatMap(b => range(b.z, b.z + b.d));
  const ysBricks = m.bricks.map(b => b.y + b.h);
  const out = [];
  out.push('=== ' + m.id + ' ===  x 跨度 ' + (maxx - minx + 1) + ' (' + minx + '..' + maxx + ')  最高点 y=' + Math.max(...ysBricks) + ' 板  z 跨度 ' + (Math.max(...zs) - Math.min(...zs) + 1) + ' (' + Math.min(...zs) + '..' + Math.max(...zs) + ')');
  const pad = String(maxy).length;
  for (let y = maxy; y >= miny; y--) {
    let row = String(y).padStart(pad) + ' ';
    for (let x = minx; x <= maxx; x++) row += cells.get(key(x, y)) || '.';
    out.push(row);
  }
  out.push(' '.repeat(pad + 1) + range(minx, maxx + 1).map(x => (x % 10 === 0 && x !== 0 ? '|' : x === 0 ? '0' : x < 0 ? '-' : x.toString().slice(-1))).join(''));
  console.log(out.join('\n'));
}
function range(a, b) { const o = []; for (let i = a; i < b; i++) o.push(i); return o; }
