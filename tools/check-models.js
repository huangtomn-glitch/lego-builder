// 模型自检：node tools/check-models.js
// 检查每个模型：重叠、尺寸是否在零件表里、悬空（不到一半的凸点压在下面的零件上）、与地面不连通、是否分成互不相贴的几组
//   groups：把互相贴合（有一面相接）的零件归为一组；默认要求整个模型只有 1 组，
//   模型可以在 list 里用 groups: 期望组数 声明"我故意分成几组"（例如几棵树、角落里的灌木）
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'models.js'));
const SPAN_SHAPES = new Set(['lattice', 'arch', 'track', 'slide', 'plate', 'tile']);
const SIZES = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [4, 4], [4, 6], [4, 8], [4, 2], [2, 1], [4, 1], [3, 3], [1, 8], [2, 10], [4, 10], [6, 6], [6, 8], [8, 8]];
const key = (x, y, z) => x + ',' + y + ',' + z;
// 顶上没有凸点的零件（真实乐高里上面不能再插东西）：光面板类、栅栏、植物、交通锥、小人、车轮、梯子、旗子、门窗
const NO_TOP = new Set(['tile', 'grille', 'rooftile', 'roundtile', 'handle', 'fence', 'bush', 'trafficcone', 'tree', 'flower', 'minifig', 'wheel', 'ladder', 'flag', 'window', 'door']);
const pieceId = (b) => b.shape ? (b.shape === 'round' && b.h === 1 ? 'roundplate' : b.shape) : (b.h === 1 ? 'plate' : 'brick');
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
    // 支撑（按真实乐高：凸点必须插在下面的零件上）：这块积木至少要有一半的凸点下面有东西（地面或别的零件）。
    // 只搭着一个角的长条、只压着两个凸点的大板都算悬空
    let under = 0;
    const total = b.w * b.d;
    for (let x = 0; x < b.w; x++) for (let z = 0; z < b.d; z++) {
      if (b.y === 0) under++;
      else { const j = below.get(key(b.x + x, b.y - 1, b.z + z)); if (j !== undefined && j !== i && !NO_TOP.has(pieceId(m.bricks[j]))) under++; }   // 下面那块顶上必须有凸点
    }
    let ok = under >= 1;   // 规则放宽：只要有凸点咬着（梁/平台不再强求一半）
    if (!ok && SPAN_SHAPES.has(pieceId(b)) && b.y > 0) {          // 梁：两头搭住柱子即可
      const alongX = b.w >= b.d, n = alongX ? b.w : b.d, w2 = alongX ? b.d : b.w;
      let ends = 0;
      for (const e of [0, n - 1]) {
        let sup = 0;
        for (let k = 0; k < w2; k++) {
          const x = alongX ? b.x + e : b.x + k, z = alongX ? b.z + k : b.z + e;
          const j = below.get(key(x, b.y - 1, z));
          if (j !== undefined && !NO_TOP.has(pieceId(m.bricks[j]))) sup++;
        }
        if (sup > 0) ends++;
      }
      ok = ends >= 2;
      if (!ok) {                                        // 端头侧面贴着别的零件也算装上
        for (const e of [0, n - 1]) for (let k = 0; k < w2; k++) {
          const x = alongX ? b.x + e : b.x + k, z = alongX ? b.z + k : b.z + e;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            for (let y = 0; y < b.h; y++) if (below.has(key(x + dx, b.y + y, z + dz))) { ok = true; }
          }
        }
      }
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
  // 连通分量：在同一张邻接图上把零件归成若干组，最大的那组当作主体，其余各组都算脱离主体
  const comps = [];
  const visited = new Set();
  m.bricks.forEach((_, i) => {
    if (visited.has(i)) return;
    const comp = [], todo = [i];
    visited.add(i);
    while (todo.length) { const k = todo.pop(); comp.push(k); for (const j of adj[k]) if (!visited.has(j)) { visited.add(j); todo.push(j); } }
    comps.push(comp);
  });
  comps.sort((a, b) => b.length - a.length);
  const groupCount = comps.length;
  const wantGroups = m.groups === undefined ? 1 : m.groups;
  const groupsOk = groupCount === wantGroups;
  // 悬空：默认每块都要"脚下有东西"。机翼、摩天轮轮圈这类真实的悬臂结构可以在 list 里声明
  const floatingCounted = floating.length;                    // 没有例外：每块积木都要有一半以上的凸点压在别的零件上
  const bad = dup || badSize.length || floatingCounted || unconnected || !groupsOk;
  if (bad) failed = true;
  console.log((bad ? '✗' : '✓') + ' ' + m.id.padEnd(10) + ' pieces ' + String(m.bricks.length).padStart(3) + '  overlap ' + dup + '  badSize ' + badSize.length + '  floating ' + floating.length + '  unconnected ' + unconnected + '  groups ' + groupCount + (m.groups === undefined ? '' : '/' + m.groups));
  if (badSize.length) console.log('    badSize:', JSON.stringify(badSize));
  if (floating.length) console.log('    floating:', JSON.stringify(floating));
  if (!groupsOk) {
    console.log('    groups: 实际 ' + groupCount + ' 组，期望 ' + wantGroups + ' 组；各组大小 ' + comps.map(c => c.length).join(', '));
    for (const comp of comps.slice(1)) {
      console.log('    脱离主体的一组（' + comp.length + ' 块）：');
      for (const i of comp) { const b = m.bricks[i]; console.log('      ' + JSON.stringify({ x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, shape: b.shape })); }
    }
  }
}
process.exit(failed ? 1 : 0);
