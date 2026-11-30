// 模型自检：node tools/check-models.js
// 检查每个模型：重叠、尺寸是否在零件表里、悬空（底下没有任何支撑）、与地面不连通
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'models.js'));
const SIZES = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [4, 4], [4, 6], [4, 8], [4, 2], [2, 1], [4, 1]];
const key = (x, y, z) => x + ',' + y + ',' + z;
let failed = false;
for (const m of window.LEGO_MODELS) {
  const below = new Map();     // 每个格子 -> 占据它的零件序号
  m.bricks.forEach((b, i) => { for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) for (let z = 0; z < b.d; z++) below.set(key(b.x + x, b.y + y, b.z + z), i); });
  let dup = 0;
  const cells = new Set();
  for (const b of m.bricks) for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) for (let z = 0; z < b.d; z++) { const k = key(b.x + x, b.y + y, b.z + z); if (cells.has(k)) dup++; cells.add(k); }
  const badSize = [], floating = [];
  m.bricks.forEach((b, i) => {
    if (!SIZES.some(([w, d]) => (w === b.w && d === b.d) || (w === b.d && d === b.w))) badSize.push([b.x, b.y, b.z, b.w, b.d]);
    if (!(b.ci >= 0 && b.ci < 24)) badSize.push(['no color', b.x, b.y, b.z]);
    if (b.shape === 'round' && (b.w !== 1 || b.d !== 1)) badSize.push(['round', b.x, b.z]);
    // 支撑：任一格正下方是地面或别的零件
    let ok = false;
    for (let x = 0; x < b.w && !ok; x++) for (let z = 0; z < b.d && !ok; z++) {
      if (b.y === 0) ok = true;
      else { const j = below.get(key(b.x + x, b.y - 1, b.z + z)); if (j !== undefined && j !== i) ok = true; }
    }
    if (!ok) floating.push([b.x, b.y, b.z, b.w, b.d, b.shape || (b.h === 1 ? 'plate' : 'brick')]);
  });
  // 连通：上下左右贴着的零件算相连，必须能连到地面
  const adj = m.bricks.map(() => new Set());
  m.bricks.forEach((b, i) => {
    for (let x = 0; x < b.w; x++) for (let y = 0; y < b.h; y++) for (let z = 0; z < b.d; z++) {
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
        const j = below.get(key(b.x + x + dx, b.y + y + dy, b.z + z + dz));
        if (j !== undefined && j !== i) { adj[i].add(j); adj[j].add(i); }
      }
    }
  });
  const seen = new Set(), stack = m.bricks.map((b, i) => b.y === 0 ? i : -1).filter(i => i >= 0);
  while (stack.length) { const i = stack.pop(); if (seen.has(i)) continue; seen.add(i); for (const j of adj[i]) if (!seen.has(j)) stack.push(j); }
  const unconnected = m.bricks.length - seen.size;
  const bad = dup || badSize.length || floating.length || unconnected;
  if (bad) failed = true;
  console.log((bad ? '✗' : '✓') + ' ' + m.id.padEnd(10) + ' pieces ' + String(m.bricks.length).padStart(3) + '  overlap ' + dup + '  badSize ' + badSize.length + '  floating ' + floating.length + '  unconnected ' + unconnected);
  if (badSize.length) console.log('    badSize:', JSON.stringify(badSize));
  if (floating.length) console.log('    floating:', JSON.stringify(floating));
}
process.exit(failed ? 1 : 0);
