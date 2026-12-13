#!/usr/bin/env node
// 确定性几何检查（不依赖视觉模型）：对称性、包围盒比例、剪影占用。
//   node tools/check-fidelity.js            # 全部模型
//   node tools/check-fidelity.js eiffel     # 指定模型
//
// 用途：视觉模型对"左右不对称""太瘦/太扁"这类问题不稳定，这里用像素栅格算：
//   mirrorX / mirrorZ = 左右 / 前后镜像差（0 = 完全对称）
//   aspect            = 宽 : 高 : 深
//   fill              = 模型在包围盒里的体素占比（越小越"镂空"）
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'models.js'));

const only = process.argv[2];
const rows = [];
for (const m of window.LEGO_MODELS) {
  if (only && m.id !== only) continue;
  const cells = new Set();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const b of m.bricks) {
    for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) for (let z = 0; z < b.d; z++) {
      const cx = b.x + x, cy = b.y + y, cz = b.z + z;
      cells.add(cx + ',' + cy + ',' + cz);
      x0 = Math.min(x0, cx); x1 = Math.max(x1, cx);
      y0 = Math.min(y0, cy); y1 = Math.max(y1, cy);
      z0 = Math.min(z0, cz); z1 = Math.max(z1, cz);
    }
  }
  const W = x1 - x0 + 1, H = y1 - y0 + 1, D = z1 - z0 + 1;
  let mx = 0, mz = 0;
  for (const k of cells) {
    const [x, y, z] = k.split(',').map(Number);
    if (!cells.has((x0 + x1 - x) + ',' + y + ',' + z)) mx++;
    if (!cells.has(x + ',' + y + ',' + (z0 + z1 - z))) mz++;
  }
  rows.push({
    id: m.id,
    pieces: m.bricks.length,
    W, H, D,
    aspect: (W / H).toFixed(2) + ' : 1' + ' : ' + (D / W).toFixed(2),
    fill: (cells.size / (W * H * D) * 100).toFixed(0) + '%',
    mirrorX: (mx / cells.size * 100).toFixed(1) + '%',
    mirrorZ: (mz / cells.size * 100).toFixed(1) + '%',
  });
}
const pad = (s, n) => String(s).padEnd(n);
console.log(pad('model', 12) + pad('pieces', 7) + pad('W×H×D', 12) + pad('W/H', 7) + pad('fill', 6) + pad('mirrorX', 9) + 'mirrorZ');
for (const r of rows) {
  console.log(pad(r.id, 12) + pad(r.pieces, 7) + pad(r.W + '×' + r.H + '×' + r.D, 12) + pad(r.aspect, 7) + pad(r.fill, 6) + pad(r.mirrorX, 9) + r.mirrorZ);
}
// 判定：对称模型（mirror < 2%）视为对称；比例参考真物
console.log('\n提示：mirrorX/Z 明显不为 0 的模型要么是有意不对称（车头/斜塔），要么是排版错位。');
console.log('真埃菲尔铁塔 高:底宽 ≈ 2.4 : 1（本引擎按 H/W 看，目标 2.2~2.6）');