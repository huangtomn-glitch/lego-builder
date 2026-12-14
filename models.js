// 模型库：每个模型返回积木列表
//   砖   {x, y, z, w, d, h:3|1, ci}
//   斜面 {x, y, z, w, d, h:3, ci, shape:'slope', dir}  dir: 0=向+x 下斜 1=+z 2=-x 3=-z（w,d 是旋转后的占地）
//   滑梯/轨道/拱门 同样带 shape:'slide'|'track'|'arch' 和 dir
//   圆件 {x, y, z, w:1, d:1, h:3|1, ci, shape:'round'}
// 规矩：每块零件底下必须有东西撑着（地面或别的零件），不许悬空。
// 颜色索引与 main.js 的 COLORS 一致（0-15 原 16 色，16-23 新增 8 色）
window.LEGO_MODELS = (function () {
  const RED = 0, ORANGE = 1, YELLOW = 2, GREEN = 3, BLUE = 4, LBLUE = 5, PINK = 7, BROWN = 8, WHITE = 9, BLACK = 10, GRAY = 11, DGRAY = 12, TAN = 13;
  const DBROWN = 16, GOLD = 17, DGREEN = 18, CREAM = 19, DRED = 20, LGREEN = 21;

  const brick = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 3, ci });
  const plate = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 1, ci });
  const slope = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 3, ci, shape: 'slope', dir });
  const slideP = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 3, ci, shape: 'slide', dir });
  const track = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 1, ci, shape: 'track', dir });
  const arch = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 3, ci, shape: 'arch', dir });
  const round = (x, y, z, ci) => ({ x, y, z, w: 1, d: 1, h: 3, ci, shape: 'round' });
  const wheel = (x, z) => ({ x, y: 0, z, w: 2, d: 1, h: 5, ci: BLACK, shape: 'wheel', dir: 1 });   // 车轮：立着的，轴向沿 z（车身横向），占地 2x1、2 块砖不到的高度
  const roundPlate = (x, y, z, ci) => ({ x, y, z, w: 1, d: 1, h: 1, ci, shape: 'round' });

  // 用 tw x td 的砖铺满一块矩形，边上不够的用小一号的补
  function tile(b, x0, z0, w, d, y, ci, tw, td) {
    for (let z = z0; z < z0 + d; z += td) for (let x = x0; x < x0 + w; x += tw) {
      const pw = Math.min(tw, x0 + w - x), pd = Math.min(td, z0 + d - z);
      b.push(brick(x, y, z, pw, pd, ci));
    }
  }
  function tileP(b, x0, z0, w, d, y, ci, tw, td) {           // 同上，但铺的是薄板
    for (let z = z0; z < z0 + d; z += td) for (let x = x0; x < x0 + w; x += tw) {
      const pw = Math.min(tw, x0 + w - x), pd = Math.min(td, z0 + d - z);
      b.push(plate(x, y, z, pw, pd, ci));
    }
  }
  // ---------- 造型工具：格子集合 + 一层层按"支撑规则"铺板 ----------
  // 一层要铺哪些格子，用 "x,z" 字符串表示
  const boxCells = (x0, z0, w, d) => {
    const o = [];
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) o.push((x0 + x) + ',' + (z0 + z));
    return o;
  };
  const ringCells = (x0, z0, w, d, t) =>                    // 边框（厚度 t）
    boxCells(x0, z0, w, d).filter(c => {
      const [x, z] = c.split(',').map(Number), nx = x - x0, nz = z - z0;
      return nx < t || nx >= w - t || nz < t || nz >= d - t;
    });
  const octCells = (x0, z0, w, d) =>                         // 去掉四个角的方框（看着更圆）
    boxCells(x0, z0, w, d).filter(c => {
      const [x, z] = c.split(',').map(Number), nx = x - x0, nz = z - z0;
      return !((nx === 0 || nx === w - 1) && (nz === 0 || nz === d - 1));
    });
  // 铺一层：从下头顶着的格子往外长，每块都要有一半凸点压在下面，优先用最大的块。
  // 架空的台面（球体、平台、树冠）都靠它 —— 别的地方自己排砖时也不用担心悬空
  const SLAB_SIZES = [[8, 8], [6, 8], [4, 8], [4, 6], [6, 6], [3, 3], [2, 8], [2, 6], [2, 4], [4, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 8], [1, 6], [1, 4], [4, 1], [1, 3], [1, 2], [2, 1], [1, 1]];
  function slab(b, y, cells, ci, h) {
    const want = new Set(cells), done = new Set(), under = new Set();
    for (const p of b) if (p.y + p.h === y) for (let x = 0; x < p.w; x++) for (let z = 0; z < p.d; z++) under.add((p.x + x) + ',' + (p.z + z));
    // 先铺"下面没托着"的外圈，再补中间：不然大块先把里圈占了，外圈就没法往外挑
    let pending = [...want].sort((a, b) => (under.has(a) ? 1 : 0) - (under.has(b) ? 1 : 0)), guard = 0;
    while (pending.length && guard++ < 3000) {
      const k = pending.shift();
      if (done.has(k)) continue;
      const [ax, az] = k.split(',').map(Number);
      let best = null;
      for (const [sw, sd] of SLAB_SIZES) for (const [pw, pd] of (sw === sd ? [[sw, sd]] : [[sw, sd], [sd, sw]])) {
        for (let ox = 0; ox < pw; ox++) for (let oz = 0; oz < pd; oz++) {
          const px = ax - ox, pz = az - oz;
          if (px < 0 || pz < 0) continue;
          let ok = true, sup = 0;
          for (let x = 0; x < pw && ok; x++) for (let z = 0; z < pd && ok; z++) {
            const kk = (px + x) + ',' + (pz + z);
            if (!want.has(kk) || done.has(kk)) ok = false; else if (under.has(kk)) sup++;
          }
          if (!ok) continue;
          const area = pw * pd;
          if (y > 0 && sup * 2 < area) continue;
          if (!best || area > best.area || (area === best.area && sup > best.sup)) best = { px, pz, pw, pd, area, sup };
        }
      }
      if (!best) { done.add(k); continue; }
      b.push(h === 1 ? plate(best.px, y, best.pz, best.pw, best.pd, ci) : brick(best.px, y, best.pz, best.pw, best.pd, ci));
      for (let x = 0; x < best.pw; x++) for (let z = 0; z < best.pd; z++) done.add((best.px + x) + ',' + (best.pz + z));
      pending = pending.filter(c => !done.has(c));
    }
  }
  // 沿着一个方框的边铺一圈向外的斜面（把方角磨圆）
  function rimSlopes(b, y, x0, z0, w, d, ci, noCorner) {
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
      const onX0 = x === 0, onX1 = x === w - 1, onZ0 = z === 0, onZ1 = z === d - 1;
      if (!(onX0 || onX1 || onZ0 || onZ1)) continue;
      if (noCorner && (onX0 || onX1) && (onZ0 || onZ1)) continue;
      b.push(slope(x0 + x, y, z0 + z, 1, 1, ci, onZ0 ? 3 : onZ1 ? 1 : onX0 ? 2 : 0));
    }
  }
  // 砌一堵 1 格厚的墙：cells 是格子，open 是门窗洞，singles 是必须单独成块的格子（墙角柱）
  // 相邻格子合并成最长 maxLen 的长条；stagger 时先放一小块，让上下层接缝错开
  function wall(b, cells, open, singles, y, place, stagger, maxLen) {
    const free = cells.filter(c => !open.has(c));
    let i = 0;
    if (stagger && free.length) { place(free[0], 1, y); i = 1; }
    while (i < free.length) {
      let len = 1;
      while (i + len < free.length && len < maxLen && free[i + len] === free[i + len - 1] + 1
             && !singles.has(free[i]) && !singles.has(free[i + len])) len++;
      place(free[i], len, y);
      i += len;
    }
  }
  const range = (a, b) => { const o = []; for (let i = a; i < b; i++) o.push(i); return o; };

  // 挪到底板正中
  function center(bricks) {
    const xs = bricks.map(b => [b.x, b.x + b.w]), zs = bricks.map(b => [b.z, b.z + b.d]);
    const minx = Math.min(...xs.map(v => v[0])), maxx = Math.max(...xs.map(v => v[1]));
    const minz = Math.min(...zs.map(v => v[0])), maxz = Math.max(...zs.map(v => v[1]));
    const dx = -minx - Math.floor((maxx - minx) / 2), dz = -minz - Math.floor((maxz - minz) / 2);
    return bricks.map(b => ({ ...b, x: b.x + dx, z: b.z + dz }));
  }

  // ---------- 小黄鸭（朝 +x：胖身子、短脖子、小方头 + 橘色扁嘴、两只橘色脚蹼） ----------
  function duck() {
    const b = [];
    const Y = YELLOW, O = ORANGE, K = BLACK, W = WHITE;
    // 1. 两只橘色脚蹼踩在地上，前面露出脚趾
    for (const z of [1, 3]) for (const x of [2, 4]) {
      b.push(plate(x, 0, z, 2, 2, O));
    }
    for (const z of [1, 4]) b.push(plate(7, 0, z, 1, 1, O), plate(8, 0, z, 1, 1, O));   // 露在前面的脚趾
    // 2. 身体：肚子一层、背上一层、再收一层，屁股上翘
    b.push(plate(2, 1, 1, 6, 4, Y));                        // 肚子底
    b.push(brick(1, 2, 1, 2, 4, Y), brick(3, 2, 1, 2, 4, Y), brick(5, 2, 1, 2, 4, Y), brick(7, 2, 1, 2, 4, Y));
    b.push(brick(1, 5, 1, 2, 4, Y), brick(3, 5, 1, 2, 4, Y), brick(5, 5, 1, 2, 4, Y), brick(7, 5, 1, 2, 4, Y));
    b.push(brick(2, 8, 1, 2, 4, Y), brick(4, 8, 1, 2, 4, Y), brick(6, 8, 1, 2, 4, Y));
    b.push(brick(1, 8, 2, 1, 2, Y), plate(1, 11, 2, 1, 2, Y));   // 翘起来的尾巴
    // 3. 短脖子 + 小方头：两侧黑眼睛，前面一张橘色的扁嘴
    b.push(brick(6, 11, 1, 2, 4, Y));                       // 脖子
    b.push(brick(5, 14, 2, 2, 2, Y));                       // 头（中间）
    for (const z of [1, 4]) b.push(brick(6, 14, z, 1, 1, Y), brick(7, 14, z, 1, 1, K));   // 黑眼睛
    b.push(plate(7, 14, 2, 2, 2, O));                       // 橘色扁嘴（薄薄两片，鸭子嘴是扁的）
    b.push(plate(7, 15, 2, 2, 2, O));                       // 嘴的上片
    b.push(brick(5, 17, 2, 2, 2, Y));   // 头顶
    for (const z of [1, 4]) b.push(plate(2, 11, z, 3, 1, W), plate(5, 11, z, 1, 1, W));   // 收在背上的白翅膀
    for (const z of [1, 4]) b.push(plate(2, 12, z, 3, 1, W));   // 翅膀再垫一层
    b.push(plate(1, 12, 2, 1, 2, Y));                      // 尾尖
    b.push(plate(4, 11, 2, 1, 2, W), plate(4, 12, 2, 1, 2, W));
    return b;
  }

  // ---------- 柴犬（站姿，朝 +x：尖三角耳、奶白的脸颊和腿、卷在背上的尾巴） ----------
  function dog() {
    const b = [];
    const O = ORANGE, C = CREAM, K = BLACK;
    const cone = (x, y, z, ci) => ({ x, y, z, w: 1, d: 1, h: 3, ci, shape: 'cone' });
    // 1. 四条腿（前后各一对），脚是奶白的袜子、前面分趾
    for (const x of [1, 5]) for (const z of [1, 3]) {
      b.push(plate(x, 0, z, 2, 2, C));                     // 脚
      b.push(plate(x + 2, 0, z, 1, 1, C), plate(x + 2, 0, z + 1, 1, 1, C));   // 脚趾
      b.push(brick(x, 1, z, 2, 2, O));                     // 大腿
      b.push(brick(x, 4, z, 2, 2, O));                     // 小腿
    }
    // 2. 身体：下面一层奶白的肚子和胸，上面一层橘色的背
    b.push(brick(0, 7, 1, 4, 4, C), brick(4, 7, 1, 4, 4, C));
    b.push(brick(0, 10, 1, 4, 4, O), brick(4, 10, 1, 4, 4, O));
    // 3. 尾巴：从屁股上立起来，再往前勾到背上 → 柴犬标志性的卷尾（侧看是个 J 形）
    b.push(brick(0, 13, 2, 2, 2, O));
    b.push(brick(1, 16, 2, 2, 2, O));
    b.push(brick(1, 19, 2, 3, 2, C));                      // 卷到背上的蓬松尾尖（奶白，和橘色背对比）
    b.push(plate(3, 22, 2, 1, 2, C));
    // 4. 脖子 + 头：脸两侧奶白，头顶两只尖耳朵，前面是奶白的嘴筒和黑鼻头
    b.push(brick(6, 13, 1, 2, 4, O));                      // 脖子
    b.push(brick(5, 16, 2, 2, 2, O));                      // 头（中间）
    for (const z of [1, 4]) b.push(brick(5, 16, z, 3, 1, C));           // 奶白的脸颊（短脸，柴犬不是长吻）
    b.push(brick(7, 16, 2, 2, 2, C));                      // 往前伸出来的奶白嘴筒
    b.push(plate(8, 19, 2, 1, 2, K));                      // 嘴筒尖上的黑鼻头
    b.push(brick(5, 19, 2, 2, 2, O));                      // 头顶
    for (const z of [1, 4]) b.push(brick(5, 19, z, 1, 1, C), brick(6, 19, z, 1, 1, K));   // 奶白的眉点 + 黑眼睛
    for (const z of [1, 4]) {                                          // 竖起的尖三角耳
      b.push(brick(6, 22, z, 1, 2, O), plate(6, 25, z, 1, 1, O));
    }
    return b;
  }

  // ---------- 小别墅（门朝 +z：屋脊沿 x 的坡屋顶 + 屋脊烟囱 + 门窗 + 门前台阶） ----------
  function villa() {
    const b = [];
    const W = 8, D = 8, LAYERS = 4;                       // 8x8 的方盒，4 块砖高（顶层当楼板）
    const xs = range(0, W), zs = range(1, D - 1);
    const front = D - 1, back = 0;
    const doorX = 4, winX = [1, 6], sideZ = [2, 5], backX = [2, 5];
    for (let L = 0; L < LAYERS; L++) {
      const y = L * 3, odd = L % 2 === 1;
      const ci = L === 0 ? DBROWN : CREAM;                // 底层深棕石基，上面奶白墙
      if (L === LAYERS - 1) { tile(b, 0, 0, W, D, y, TAN, 4, 4); continue; }   // 顶层实心楼板，托住屋顶
      const win = L >= 1;                                 // 窗户占 2 块砖高（y=3..8）
      wall(b, xs, new Set(win ? [doorX].concat(winX) : [doorX]), new Set(), y, (a, len, yy) => b.push(brick(a, yy, front, len, 1, ci)), odd, 6);
      wall(b, xs, win ? new Set(backX) : new Set(), new Set(), y, (a, len, yy) => b.push(brick(a, yy, back, len, 1, ci)), odd, 6);
      wall(b, zs, win ? new Set(sideZ) : new Set(), new Set(), y, (a, len, yy) => b.push(brick(0, yy, a, 1, len, ci)), odd, 6);
      wall(b, zs, win ? new Set(sideZ) : new Set(), new Set(), y, (a, len, yy) => b.push(brick(W - 1, yy, a, 1, len, ci)), odd, 6);
      b.push(brick(1, y, 1, 6, 6, ci));                   // 里屋填实，上层填块和楼板才站得住
    }
    b.push({ x: doorX, y: 0, z: front, w: 1, d: 1, h: 9, ci: DBROWN, shape: 'door', dir: 0 });
    for (const x of winX) b.push({ x, y: 3, z: front, w: 1, d: 1, h: 6, ci: LBLUE, shape: 'window', dir: 0 });
    for (const x of backX) b.push({ x, y: 3, z: back, w: 1, d: 1, h: 6, ci: LBLUE, shape: 'window', dir: 2 });
    for (const z of sideZ) {
      b.push({ x: 0, y: 3, z, w: 1, d: 1, h: 6, ci: LBLUE, shape: 'window', dir: 3 });
      b.push({ x: W - 1, y: 3, z, w: 1, d: 1, h: 6, ci: LBLUE, shape: 'window', dir: 1 });
    }
    // 屋顶：屋脊沿 x。前后各三级斜面，一级比一级高、往里收，形成真正的坡屋顶和红三角山墙
    const ry = LAYERS * 3;
    b.push(slope(0, ry, 0, W, 2, DRED, 3), slope(0, ry, 6, W, 2, DRED, 1));
    b.push(slope(0, ry + 3, 1, W, 2, DRED, 3), slope(0, ry + 3, 5, W, 2, DRED, 1));
    b.push(slope(0, ry + 6, 2, W, 2, DRED, 3), slope(0, ry + 6, 4, W, 2, DRED, 1));
    b.push(plate(0, ry + 9, 3, W, 2, DRED));                       // 屋脊压条
    b.push(brick(2, ry + 10, 3, 2, 2, DGRAY), plate(2, ry + 13, 3, 2, 2, DGRAY));   // 烟囱：长在屋脊上
    b.push(brick(3, 0, D, 2, 1, GRAY), plate(3, 0, D + 1, 2, 1, GRAY));             // 门前台阶 + 小路
    b.push(round(1, 0, D, LGREEN), roundPlate(1, 3, D, LGREEN));                    // 门边灌木
    b.push(round(6, 0, D, LGREEN), roundPlate(6, 3, D, LGREEN));
    return b;
  }

  // ---------- 城堡（城门朝 +z：四角红顶塔楼 + 城垛 + 拱形城门 + 红顶主楼） ----------
  function castle() {
    const b = [];
    const N = 12, front = N - 1, back = 0;
    const xs = range(3, N - 3), zs = range(3, N - 3);      // 城墙只铺在角楼之间
    for (const [tx, tz] of [[0, 0], [N - 3, 0], [0, N - 3], [N - 3, N - 3]]) {
      for (let i = 0; i < 5; i++) b.push(brick(tx, i * 3, tz, 3, 3, GRAY));        // 3x3 实心塔身，5 块砖高
      for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) {               // 红色四坡尖顶
        if (dx === 1 && dz === 1) { b.push(brick(tx + 1, 15, tz + 1, 1, 1, DRED)); continue; }
        const dir = dz === 0 ? 3 : dz === 2 ? 1 : dx === 0 ? 2 : 0;
        b.push(slope(tx + dx, 15, tz + dz, 1, 1, DRED, dir));
      }
    }
    for (let i = 0; i < 3; i++) {                                                  // 城墙 3 块砖高
      const y = i * 3, odd = i % 2 === 1;
      wall(b, xs, new Set([5, 6]), new Set(), y, (a, len, yy) => b.push(brick(a, yy, front, len, 1, GRAY)), odd, 3);
      wall(b, xs, new Set(), new Set(), y, (a, len, yy) => b.push(brick(a, yy, back, len, 1, GRAY)), odd, 3);
      wall(b, zs, new Set(), new Set(), y, (a, len, yy) => b.push(brick(0, yy, a, 1, len, GRAY)), odd, 3);
      wall(b, zs, new Set(), new Set(), y, (a, len, yy) => b.push(brick(N - 1, yy, a, 1, len, GRAY)), odd, 3);
    }
    b.push(brick(5, 0, front, 2, 1, DBROWN), brick(5, 3, front, 2, 1, DBROWN));     // 木门板
    b.push(arch(5, 6, front, 2, 1, GRAY, 0));                                       // 石拱门楣（中间带圆弧）
    for (const x of [3, 7]) { b.push(brick(x, 9, front, 2, 1, GRAY), brick(x, 9, back, 2, 1, GRAY)); }   // 城垛
    for (const z of [3, 7]) { b.push(brick(0, 9, z, 1, 2, GRAY), brick(N - 1, 9, z, 1, 2, GRAY)); }
    b.push(brick(5, 9, front, 2, 1, GRAY), brick(5, 12, front, 2, 1, GRAY), plate(5, 15, front, 2, 1, DRED));   // 城门楼 + 红顶
    for (let i = 0; i < 6; i++) b.push(brick(4, i * 3, 1, 4, 4, GRAY));             // 主楼 4x4，6 块砖高（贴着后墙）
    b.push(plate(4, 18, 1, 4, 4, GRAY));
    b.push(slope(4, 19, 1, 4, 2, DRED, 3), slope(4, 19, 3, 4, 2, DRED, 1), plate(4, 22, 2, 4, 2, DRED));   // 主楼红色人字屋顶
    b.push(plate(5, 0, N, 2, 1, GRAY));                                             // 门前石板
    return b;
  }

  // ---------- 小轿车（车头朝 +x）：三厢轿车的剪影——光面引擎盖/后备箱、斜挡风、白车顶、四个轮子 ----------
  function car() {
    const b = [];
    const smooth = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 1, ci, shape: 'tile' });   // 光面板：喷漆车身，没有凸点
    // 车轮：车尾轴 x=1、车头轴 x=9（轮距 8 格）；车身 4 格宽，轮子在两侧 z=-1 / z=4
    for (const [x, z] of [[1, -1], [1, 4], [9, -1], [9, 4]]) b.push(wheel(x, z));
    // 车轴 + 两轴之间的底盘纵梁：深灰，顶面 y=5 正好托住车身
    for (const x of [1, 9]) b.push(brick(x, 0, 0, 2, 4, DGRAY), plate(x, 3, 0, 2, 4, DGRAY), plate(x, 4, 0, 2, 4, DGRAY));
    b.push(brick(3, 0, 0, 6, 4, DGRAY), plate(3, 3, 0, 6, 4, DGRAY), plate(3, 4, 0, 6, 4, DGRAY));
    // 车身下段：12 格长、4 格宽，2x2 一块块铺，每块都有一半压在车轴或纵梁上
    for (let x = 0; x < 12; x += 2) for (const z of [0, 2]) b.push(brick(x, 5, z, 2, 2, RED));
    // 引擎盖、后备箱用光面板：车身是「喷漆」的，不会看成敞开的车斗
    b.push(smooth(1, 8, 0, 1, 4, RED), smooth(10, 8, 0, 1, 4, RED));
    // 车头：两个黄灯 + 深灰格栅；车尾：两个橙灯 + 深灰牌照板
    b.push(roundPlate(11, 8, 0, YELLOW), roundPlate(11, 8, 3, YELLOW), plate(11, 8, 1, 1, 2, DGRAY));
    b.push(roundPlate(0, 8, 0, ORANGE), roundPlate(0, 8, 3, ORANGE), plate(0, 8, 1, 1, 2, DGRAY));
    // 座舱：后挡风斜面 + 两侧整条车窗 + 前挡风斜面 + 白色光面车顶
    b.push(slope(2, 8, 0, 1, 4, LBLUE, 2));
    for (const z of [0, 3]) b.push(brick(3, 8, z, 4, 1, LBLUE), brick(7, 8, z, 2, 1, LBLUE));
    b.push(brick(5, 8, 1, 1, 2, RED), brick(8, 8, 1, 1, 2, RED));                                   // 座舱立柱，把车顶托稳
    b.push(slope(9, 8, 0, 1, 4, LBLUE, 0));
    b.push(smooth(3, 11, 0, 4, 4, RED), smooth(7, 11, 0, 2, 4, RED));
    return b;
  }

  // ---------- 小火箭（细长箭体 + 收尖的头锥 + 四片尾翼 + 两侧助推器） ----------
  function rocket() {
    const b = [];
    // 箭体：2x2 的圆砖柱，6 层（第 5 层是红环），细长
    for (let L = 0; L < 7; L++) {
      const y = L * 3, ci = L === 4 ? RED : WHITE;
      for (const x of [0, 1]) for (const z of [0, 1]) b.push(round(x, y, z, ci));
    }
    b.push(plate(0, 21, 0, 2, 2, RED));                                        // 头锥底座（薄板收口）
    b.push({ x: 0, y: 22, z: 0, w: 1, d: 1, h: 3, ci: RED, shape: 'cone' });   // 单根圆锥尖头
    // 四片尾翼：前后左右各一片 1x2 的砖 + 向外收尖的斜面
    b.push(brick(-1, 0, 0, 1, 2, RED), slope(-1, 3, 0, 1, 2, RED, 2));
    b.push(brick(2, 0, 0, 1, 2, RED), slope(2, 3, 0, 1, 2, RED, 0));
    b.push(brick(0, 0, -1, 2, 1, RED), slope(0, 3, -1, 2, 1, RED, 3));
    b.push(brick(0, 0, 2, 2, 1, RED), slope(0, 3, 2, 2, 1, RED, 1));
    // 助推器：左右各一根圆砖柱，红底白身
    for (const [px, pz] of [[-2, 1], [3, 1]]) {
      b.push(round(px, 0, pz, RED), round(px, 3, pz, WHITE), round(px, 6, pz, WHITE), roundPlate(px, 9, pz, WHITE));
    }
    return b;
  }

  // ---------- 大树和花园 ----------
  function tree() {
    const b = [];
    // 粗树干（2x2 方柱），三层砖高
    for (const y of [0, 3, 6]) b.push(brick(4, y, 4, 2, 2, DBROWN));
    // 树冠：从树干顶上用薄板一级级撑开，然后一层比一层宽，中间最宽，往上收圆
    b.push(plate(4, 9, 4, 2, 2, DGREEN));
    b.push(plate(3, 10, 4, 4, 2, DGREEN));
    slab(b, 11, boxCells(3, 3, 4, 4), DGREEN, 1);
    for (const y of [12, 13]) slab(b, y, octCells(1, 1, 8, 8), GREEN, 1);
    slab(b, 14, octCells(1, 1, 8, 8), GREEN, 3);
    slab(b, 17, octCells(1, 1, 8, 8), GREEN, 3);
    slab(b, 20, boxCells(3, 3, 4, 4), DGREEN, 3);
    rimSlopes(b, 20, 1, 1, 8, 8, DGREEN, true);          // 最宽那一层的边上一圈斜面，树冠就不是方块了
    slab(b, 23, boxCells(4, 4, 2, 2), LGREEN, 3);
    // 花园：几棵小树，花和灌木紧挨着它们（每一坨是独立一组，list 里声明 groups）
    const mini = (x, z, ci) => b.push({ x, y: 0, z, w: 2, d: 2, h: 9, ci, shape: 'tree' });
    mini(11, 1, GREEN);      b.push(roundPlate(13, 0, 1, YELLOW));
    mini(11, 8, DGREEN);     b.push(round(13, 0, 8, LGREEN), roundPlate(13, 3, 8, RED));
    mini(-5, -4, GREEN);     b.push(round(-6, 0, -4, GREEN), roundPlate(-6, 3, -4, PINK));
    mini(-5, 9, DGREEN);     mini(-3, 9, GREEN);
    return b;
  }

  // ---------- 滑梯乐园（攀爬塔台在中间，左边秋千架，右边两段滑梯接沙坑） ----------
  function playground() {
    const b = [];
    // 攀爬塔台：x=0..3, z=2..5
    for (const [px, pz] of [[0, 2], [2, 2], [0, 4], [2, 4]]) for (let i = 0; i < 2; i++)
      b.push(brick(px, i * 3, pz, 2, 2, [BLUE, YELLOW][i]));
    b.push(plate(0, 6, 2, 4, 4, YELLOW));                                                        // 平台
    b.push(slope(0, 7, 2, 4, 1, BLUE, 3), slope(0, 7, 5, 4, 1, BLUE, 1), slope(0, 7, 3, 1, 2, BLUE, 2), slope(3, 7, 3, 1, 2, BLUE, 0), brick(1, 7, 3, 2, 2, BLUE));
    b.push({ x: 1, y: 0, z: 6, w: 1, d: 1, h: 12, ci: DBROWN, shape: 'ladder', dir: 3 });         // 塔台爬梯
    // 右边：两段红色滑梯接到沙坑
    b.push(brick(4, 0, 2, 2, 2, RED));
    b.push(slideP(4, 3, 2, 3, 2, RED, 0), slideP(6, 0, 2, 3, 2, RED, 0));
    b.push(plate(9, 0, 2, 4, 4, TAN));                                                           // 沙坑
    // 左边：秋千架（两根 2x2 白柱 + 红色横杆 + 两根链条 + 金色座椅）
    for (const sx of [-6, -2]) for (let i = 0; i < 3; i++) b.push(brick(sx, i * 3, 3, 2, 2, WHITE));
    b.push(plate(-6, 9, 3, 6, 1, RED));
    for (const cx of [-4, -3]) {
      b.push(brick(cx, 0, 3, 1, 1, GRAY), brick(cx, 4, 3, 1, 1, GRAY), plate(cx, 7, 3, 1, 1, GRAY), plate(cx, 8, 3, 1, 1, GRAY));
    }
    b.push(plate(-4, 3, 3, 2, 1, GOLD));                                                         // 座椅
    b.push(round(0, 0, 6, LGREEN), roundPlate(0, 3, 6, LGREEN), round(3, 0, 6, LGREEN), roundPlate(3, 3, 6, LGREEN));   // 塔边灌木
    // 三处独立的绿地
    b.push({ x: 6, y: 0, z: -3, w: 2, d: 2, h: 9, ci: GREEN, shape: 'tree' });
    b.push({ x: 9, y: 0, z: -3, w: 2, d: 2, h: 9, ci: GREEN, shape: 'tree' });
    b.push({ x: 13, y: 0, z: 6, w: 1, d: 1, h: 3, ci: RED, shape: 'flower' });
    return b;
  }

  // ---------- 火车站（两层砖高的站台 + 柱廊雨棚 + 长椅 + 站钟 + 停靠的列车） ----------
  // 镜头从 +x/+z 看：列车放在站台前面（z=6..8），车头朝向镜头一侧
  function station() {
    const b = [];
    // 站台：两层灰砖 + 一层沙色薄板，靠轨道一侧（z=5）铺黄色安全线
    tile(b, -11, 0, 21, 6, 0, GRAY, 4, 6);
    tile(b, -11, 0, 21, 6, 3, GRAY, 4, 6);
    tileP(b, -11, 0, 21, 6, 6, TAN, 4, 6);
    for (let x = -5; x < 7; x += 4) b.push(plate(x, 7, 5, 4, 1, YELLOW));
    // 雨棚：2x2 灰柱子两排（z=1 / z=3），柱顶 4x2 暗红顶板 + 白色檐口
    for (const x of [-8, -4, 0, 4]) for (const z of [1, 3]) {
      b.push(brick(x, 7, z, 2, 2, DGRAY), brick(x, 10, z, 2, 2, DGRAY));
    }
    for (const x of [-8, -4, 0, 4]) for (const z of [1, 3]) b.push(plate(x, 13, z, 4, 2, DRED));
    for (const x of [-8, -4, 0, 4]) b.push(plate(x, 14, 4, 4, 1, WHITE));
    // 长椅（站台右端，正对镜头）：两条椅腿 + 椅面 + 靠背
    b.push(brick(7, 7, 5, 1, 1, GRAY), brick(9, 7, 5, 1, 1, GRAY));
    b.push(plate(7, 10, 5, 3, 1, BROWN), brick(7, 11, 5, 3, 1, CREAM));
    // 站房（站台左端）：两砖高的墙 + 浅蓝窗 + 人字红屋顶，比雨棚高一截
    b.push(brick(-11, 7, 2, 3, 3, TAN));
    b.push(brick(-11, 10, 2, 3, 2, CREAM), brick(-11, 10, 4, 1, 1, CREAM), brick(-9, 10, 4, 1, 1, CREAM), brick(-10, 10, 4, 1, 1, LBLUE));
    b.push(slope(-11, 13, 2, 3, 1, DRED, 3), slope(-11, 13, 4, 3, 1, DRED, 1), brick(-11, 13, 3, 3, 1, DRED));
    b.push(plate(-11, 16, 3, 3, 1, DRED));
    // 站钟：2x2 的钟柱，柱顶一块 2x2 白表盘 + 黑点，高过雨棚
    for (const y of [7, 10, 13]) for (const x of [8, 9]) for (const z of [1, 2]) b.push(round(x, y, z, DGRAY));
    b.push(plate(8, 16, 1, 2, 2, WHITE));
    b.push(roundPlate(9, 17, 2, BLACK), roundPlate(8, 17, 1, BLACK));
    // 停靠的列车：深灰轨道床 + 白色车厢 + 红色车头（车头朝镜头）
    for (let x = -6; x < 6; x += 2) b.push(plate(x, 0, 6, 2, 3, DGRAY));
    for (const x of [-5, -3, -1]) {
      b.push(brick(x, 1, 6, 2, 3, WHITE), brick(x, 4, 6, 2, 3, LBLUE), plate(x, 7, 6, 2, 3, BLUE));
    }
    for (const x of [1, 3]) {
      b.push(brick(x, 1, 6, 2, 3, RED), brick(x, 4, 6, 2, 3, LBLUE), plate(x, 7, 6, 2, 3, DRED));
    }
    b.push(slope(5, 1, 6, 1, 3, RED, 0));                                       // 车头斜面
    return b;
  }

// ---------- 帆船（船头朝 +x）：红色船底 + 白色舷侧 + 木桅杆 + 两片大三角帆 ----------
  function sailboat() {
    const b = [];
    // 船体：14 格长、6 格宽；深红船底 + 白色舷侧，船头往前收尖
    tile(b, 0, 0, 14, 6, 0, DRED, 2, 6);
    tile(b, 0, 0, 14, 6, 3, WHITE, 2, 6);
    for (const z of [0, 2, 4]) b.push(slope(14, 0, z, 1, 2, DRED, 0), slope(14, 3, z, 1, 2, WHITE, 0));
    tileP(b, 0, 0, 14, 6, 6, TAN, 2, 6);                                  // 甲板
    // 舷墙：左右两条 + 船尾横挡；甲板一侧一个小舱口
    for (const z of [0, 5]) b.push(brick(0, 7, z, 6, 1, WHITE), brick(6, 7, z, 6, 1, WHITE), brick(12, 7, z, 2, 1, WHITE));
    b.push(brick(3, 7, 3, 3, 2, WHITE));
    // 桅杆：1x1 棕色圆砖，从甲板立到 y=25（比船还长，帆才显得大）
    for (const y of [7, 10, 13, 16, 19, 22]) b.push(round(6, y, 2, BROWN));
    // 主帆（桅杆后面）：大三角，越往后越矮；最底一排是棕色的帆桁
    for (const [x, n] of [[5, 6], [4, 5], [3, 4], [2, 3], [1, 2], [0, 1]]) {
      for (let i = 0; i < n; i++) b.push(brick(x, 7 + i * 3, 2, 1, 1, i === 0 ? BROWN : WHITE));
    }
    // 前帆（桅杆前面）：反方向的三角，越往前越矮
    for (const [x, n] of [[7, 6], [8, 5], [9, 4], [10, 3], [11, 2], [12, 1]]) {
      for (let i = 0; i < n; i++) b.push(brick(x, 7 + i * 3, 2, 1, 1, CREAM));
    }
    return b;
  }

  // ---------- 飞机（机头朝 +x）：细长机身 + 大后掠主翼 + 平尾 + 垂尾，客机的三条轮廓线 ----------
  function airplane() {
    const b = [];
    // 机身：4 格宽、16 格长，下层机身
    b.push(brick(0, 0, -2, 4, 4, WHITE), brick(4, 0, -2, 4, 4, WHITE), brick(8, 0, -2, 4, 4, WHITE));
    b.push(brick(12, 0, -2, 2, 4, WHITE), brick(14, 0, -2, 1, 4, WHITE));
    b.push(slope(15, 0, -2, 1, 4, WHITE, 0));                       // 机头下巴往前收
    // 中层舷窗带：两侧浅蓝、中间白色
    for (const x of [0, 4, 8]) {
      b.push(brick(x, 3, -2, 4, 1, LBLUE), brick(x, 3, 1, 4, 1, LBLUE), brick(x, 3, -1, 4, 2, WHITE));
    }
    b.push(brick(12, 3, -2, 2, 1, LBLUE), brick(12, 3, 1, 2, 1, LBLUE), brick(12, 3, -1, 2, 2, WHITE));
    b.push(slope(14, 3, -2, 1, 2, LBLUE, 0), slope(14, 3, 0, 1, 2, LBLUE, 0));   // 驾驶舱挡风
    // 上层：收窄成 2 格宽，机头再收一格
    b.push(brick(4, 6, -1, 4, 2, WHITE), brick(8, 6, -1, 4, 2, WHITE), brick(12, 6, -1, 2, 2, WHITE));
    b.push(slope(14, 6, -1, 1, 2, WHITE, 0));
    // 主翼：贴着机身两侧从 y=0 展开（低单翼），后缘后掠
    for (const [x, len, z] of [[5, 6, -3], [6, 6, -4], [7, 4, -5], [8, 3, -6], [9, 2, -7]]) {
      b.push(brick(x, 0, z, len, 1, BLUE), brick(x, 0, -1 - z, len, 1, BLUE));    // z 与 1-z 关于机身中线对称
    }
    // 平尾：架在机身尾段顶上（机身两层的顶面），跨度 8
    b.push(brick(0, 6, -4, 2, 8, BLUE), brick(2, 6, -4, 2, 8, BLUE));
    // 垂尾：三层、逐层往后收的斜前缘
    b.push(brick(0, 9, -1, 3, 2, RED), brick(0, 12, -1, 2, 2, RED));
    b.push(brick(0, 15, -1, 1, 2, RED), slope(1, 15, -1, 1, 2, RED, 0));
    return b;
  }

  // ---------- 霸王龙（朝 +x：高胯粗腿、水平长尾、又短又厚的方头 + 张嘴露牙） ----------
  function trex() {
    const b = [];
    const G = DGREEN, C = CREAM, W = WHITE, Y = YELLOW;
    // 1. 两条粗腿站在身体两侧（中间留缝，一眼看出是两条腿），脚掌往前伸、脚趾分开
    for (const [z, fx] of [[0, 0], [4, 1]]) {
      b.push(plate(fx, 0, z, 6, 2, G));                    // 脚掌（宽，稳稳地踩在地上）
      b.push(brick(1, 1, z, 3, 2, G));                     // 小腿
      b.push(brick(1, 4, z, 4, 2, G));                     // 大腿
      b.push(brick(1, 7, z, 4, 2, G));                     // 大腿上段（把胯顶高）
      b.push(plate(fx + 6, 0, z, 1, 2, G));                // 三趾的脚趾
      b.push(plate(fx + 7, 0, z, 1, 1, C), plate(fx + 7, 0, z + 1, 1, 1, C));   // 爪子尖
    }
    // 2. 躯干：下面是奶白的肚子，上面是墨绿的背，胯再高一层 → 背高肚子沉
    b.push(brick(1, 10, 1, 1, 4, C), brick(2, 10, 1, 1, 4, C), brick(3, 10, 1, 1, 4, C), brick(4, 10, 1, 1, 4, C));
    b.push(brick(-1, 13, 1, 4, 4, G), brick(3, 13, 1, 4, 4, G));         // 背 / 胸（x=-1..6）
    b.push(brick(1, 16, 1, 4, 4, G));                                    // 胯（比背高一层）
    // 3. 尾巴：粗尾根，往后一块板一步只抬 1 块板 → 又粗又长又平
    b.push(brick(-3, 16, 1, 4, 4, G));                                   // 尾根（粗）
    b.push(plate(-5, 19, 1, 6, 4, G));                                   // 尾根后面还是 4 格宽
    b.push(plate(-8, 20, 1, 6, 2, G));                                   // 收窄成 2 格宽
    b.push(plate(-10, 21, 1, 4, 2, G));
    b.push(plate(-12, 22, 1, 4, 2, G));
    b.push(slope(-13, 23, 1, 2, 2, G, 2));                               // 尾尖
    // 4. 头：长颚、厚头骨，张开的嘴是黑的口腔 + 前面一排白牙
    b.push(brick(5, 16, 1, 4, 4, G));                                    // 脖子（一砖高，把头抬到和背同高）
    b.push(brick(5, 19, 1, 6, 4, G));                                    // 下颚（长、厚）
    b.push(plate(5, 22, 1, 2, 4, G));                                    // 咬合后部 / 脸颊
    b.push(plate(7, 22, 1, 2, 2, BLACK), plate(7, 22, 3, 2, 2, BLACK));  // 口腔（黑色的嘴缝）
    b.push(plate(9, 22, 1, 2, 2, W), plate(9, 22, 3, 2, 2, W));          // 前面的白牙
    b.push(brick(5, 23, 2, 4, 2, G), brick(9, 23, 2, 2, 2, G));         // 上颚（前面收窄成 2 格宽）
    for (const z of [1, 4]) b.push(brick(5, 23, z, 3, 1, G), brick(8, 23, z, 1, 1, Y));  // 侧墙 + 黄眼睛
    b.push(plate(5, 26, 1, 2, 4, G));                                    // 头顶
    b.push(slope(7, 26, 1, 2, 4, G, 0));                                 // 眉骨
    b.push(slope(9, 26, 1, 2, 4, G, 0));                                 // 吻部往前下斜收
    return b;
  }

  // ---------- 旋转木马（八角圆台 + 红白大鼓 + 尖顶条纹帐篷 + 外圈木马挂杆） ----------
  function carousel() {
    const b = [];
    // 八角圆台（12x12 切角）
    b.push(plate(2, 0, 2, 8, 8, DRED), plate(0, 0, 2, 2, 8, DRED), plate(10, 0, 2, 2, 8, DRED), plate(2, 0, 0, 8, 2, DRED), plate(2, 0, 10, 8, 2, DRED));
    for (let i = 0; i < 4; i++) b.push(brick(3, 1 + i * 3, 3, 6, 6, i % 2 ? WHITE : RED));        // 红白大鼓
    // 帐篷顶：6x6 -> 4x4 -> 2x2，每层边上加一圈斜面，一层层收成尖顶
    b.push(brick(4, 13, 4, 4, 4, WHITE));
    for (const [rx, rw] of [[3, 2], [5, 2], [7, 2]]) {                                    // 檐口一圈红白相间的斜面
      b.push(slope(rx, 13, 3, rw, 1, rw === 2 && rx === 5 ? WHITE : RED, 3), slope(rx, 13, 8, rw, 1, rx === 5 ? WHITE : RED, 1));
    }
    for (const rz of [4, 6]) { b.push(slope(3, 13, rz, 1, 2, rz === 6 ? WHITE : RED, 2), slope(8, 13, rz, 1, 2, rz === 6 ? WHITE : RED, 0)); }
    b.push(brick(5, 16, 5, 2, 2, RED));
    b.push(slope(4, 16, 4, 4, 1, WHITE, 3), slope(4, 16, 7, 4, 1, WHITE, 1), slope(4, 16, 5, 1, 2, WHITE, 2), slope(7, 16, 5, 1, 2, WHITE, 0));
    b.push(slope(4, 19, 4, 1, 1, RED, 2), slope(5, 19, 4, 1, 1, RED, 0), slope(4, 19, 5, 1, 1, RED, 2), slope(5, 19, 5, 1, 1, RED, 0));
    b.push(roundPlate(4, 22, 4, RED), roundPlate(5, 22, 4, RED), roundPlate(4, 22, 5, RED), roundPlate(5, 22, 5, RED));   // 尖顶上的红球
    // 外圈四匹木马：铜柱 + 马身 + 马头
    for (const [px, pz, bx, bz, bw, bd, hx, hz] of [
      [1, 5, 1, 5, 2, 1, 2, 5], [10, 5, 9, 5, 2, 1, 9, 5],
      [5, 1, 5, 1, 1, 2, 5, 2], [5, 10, 5, 9, 1, 2, 5, 9],
    ]) {
      b.push(round(px, 1, pz, GOLD), round(px, 4, pz, GOLD));
      b.push(brick(bx, 7, bz, bw, bd, DBROWN));
      b.push(round(hx, 10, hz, WHITE));
    }
    for (const [lx, lz] of [[0, 5], [11, 5], [5, 0], [5, 11]]) b.push(roundPlate(lx, 1, lz, YELLOW));   // 台边的灯
    return b;
  }

  // ---------- 灯塔（门朝 +z：红白条纹塔身 + 瞭望台栏杆 + 灯室 + 红色尖顶） ----------
  function lighthouse() {
    const b = [];
    const N = 4, stripes = [GRAY, RED, WHITE, RED, WHITE, RED, WHITE, RED];   // 底层灰色石基，上面红白相间
    b.push(plate(-1, 0, 0, 1, 4, GRAY), plate(N, 0, 0, 1, 4, GRAY), plate(0, 0, -1, N, 1, GRAY), plate(0, 0, N, N, 1, GRAY));
    for (let i = 0; i < stripes.length; i++) {
      const y = i * 3, ci = stripes[i];
      b.push(brick(0, y, 0, 2, 3, ci), brick(2, y, 0, 2, 3, ci));               // 塔身里侧
      if (i < 3) b.push(brick(0, y, 3, 1, 1, ci), brick(2, y, 3, 2, 1, ci));     // 底下三层正面留门洞
      else b.push(brick(0, y, 3, N, 1, ci));                                      // 上面几层正面是整条
    }
    b.push({ x: 1, y: 0, z: 3, w: 1, d: 1, h: 9, ci: DBROWN, shape: 'door', dir: 0 });
    const gy = stripes.length * 3;                                              // 24：瞭望台
    b.push(plate(0, gy, 0, 4, 4, GRAY));
    b.push({ x: 0, y: gy + 1, z: 0, w: 4, d: 1, h: 3, ci: WHITE, shape: 'fence', dir: 0 });
    b.push({ x: 0, y: gy + 1, z: 3, w: 4, d: 1, h: 3, ci: WHITE, shape: 'fence', dir: 0 });
    b.push(brick(1, gy + 1, 1, 2, 2, LBLUE), brick(1, gy + 4, 1, 2, 2, LBLUE), brick(1, gy + 7, 1, 2, 2, LBLUE));   // 灯室玻璃
    b.push(brick(1, gy + 10, 1, 2, 2, DGRAY));                                   // 塔帽底座
    b.push(slope(1, gy + 13, 1, 1, 1, RED, 2), slope(2, gy + 13, 1, 1, 1, RED, 0), slope(1, gy + 13, 2, 1, 1, RED, 2), slope(2, gy + 13, 2, 1, 1, RED, 0));
    b.push(brick(2, gy + 16, 2, 1, 1, RED));                                          // 尖顶下面再收一节
    b.push({ x: 2, y: gy + 19, z: 2, w: 1, d: 1, h: 3, ci: RED, shape: 'cone' });   // 红色尖顶
    b.push({ x: 5, y: 0, z: 1, w: 1, d: 1, h: 12, ci: DBROWN, shape: 'ladder', dir: 3 });   // 靠在塔边的梯子
    b.push(round(-2, 0, 2, GRAY), roundPlate(-2, 3, 2, GRAY), round(5, 0, 2, GRAY), roundPlate(5, 3, 2, GRAY));   // 礁石
    b.push(round(0, 0, -2, GRAY), round(3, 0, -2, GRAY));
    b.push(round(-1, 0, 4, LGREEN), roundPlate(-1, 3, 4, LGREEN), round(5, 0, 3, LGREEN), roundPlate(5, 3, 3, LGREEN));   // 灌木
    return b;
  }

  // ---------- 蒸汽小火车（车头朝 +x：车头 + 煤水车 + 客车厢） ----------
  function train() {
    const b = [];
    const wheelY = (x, y, z) => ({ x, y, z, w: 2, d: 1, h: 5, ci: BLACK, shape: 'wheel', dir: 1 });
    const win = (x, y, z, dir) => ({ x, y, z, w: 1, d: 1, h: 6, ci: LBLUE, shape: 'window', dir });
    for (const x of [0, 3, 7, -4, -10, -8]) for (const z of [-1, 4]) b.push(wheelY(x, 0, z));   // 三组 + 一组 + 两组车轮
    tile(b, -11, 0, 22, 4, 0, DGRAY, 4, 4);                   // 车架梁：贯通全车，压在两根轮轴之间
    tileP(b, -11, 0, 22, 4, 3, DGRAY, 4, 4);
    tileP(b, -11, 0, 22, 4, 4, DGRAY, 4, 4);
    for (let x = 0; x < 10; x += 2) b.push(brick(x, 5, 0, 2, 4, DGRAY));   // 车头走台板
    // 驾驶室（x=0..3）：红色墙，两侧各两扇窗，顶上暗红车顶
    b.push(brick(0, 8, 0, 1, 1, RED), win(1, 8, 0, 3), win(2, 8, 0, 3), brick(3, 8, 0, 1, 1, RED));
    b.push(brick(0, 8, 3, 1, 1, RED), win(1, 8, 3, 0), win(2, 8, 3, 0), brick(3, 8, 3, 1, 1, RED));
    b.push(brick(0, 8, 1, 4, 2, RED));
    b.push(brick(0, 11, 0, 1, 1, RED), brick(3, 11, 0, 1, 1, RED), brick(0, 11, 3, 1, 1, RED), brick(3, 11, 3, 1, 1, RED), brick(0, 11, 1, 4, 2, RED));
    b.push(brick(0, 14, 0, 4, 4, RED), plate(0, 17, 0, 4, 4, DRED));
    // 锅炉（x=4..9）：绿色，顶上两排圆砖做出圆柱感
    b.push(brick(4, 8, 0, 2, 4, DGREEN), brick(6, 8, 0, 2, 4, DGREEN), brick(8, 8, 0, 2, 4, DGREEN));
    for (let x = 4; x < 10; x++) for (const z of [1, 2]) b.push(round(x, 11, z, DGREEN));
    b.push(round(8, 14, 1, BLACK), round(8, 17, 1, BLACK), roundPlate(8, 20, 1, BLACK));   // 烟囱
    b.push(round(5, 14, 2, GOLD), roundPlate(5, 17, 2, GOLD));                             // 金色汽包
    b.push(roundPlate(9, 14, 2, YELLOW));                                                  // 车头灯
    b.push(slope(10, 5, 0, 1, 2, RED, 0), slope(10, 5, 2, 1, 2, RED, 0));                 // 排障器
    // 煤水车（x=-4..-1）：暗红车斗 + 顶上黑煤
    b.push(brick(-4, 5, 0, 2, 4, DRED), brick(-2, 5, 0, 2, 4, DRED));
    b.push(brick(-4, 8, 0, 2, 4, DRED), brick(-2, 8, 0, 2, 4, DRED));
    b.push(brick(-4, 11, 0, 2, 4, BLACK), brick(-2, 11, 0, 2, 4, BLACK));
    b.push(round(-3, 14, 1, BLACK), round(-3, 14, 2, BLACK));
    // 客车厢（x=-10..-7）：红车身 + 两侧各两扇窗 + 奶白腰线 + 暗红车顶（比车头低一头）
    b.push(brick(-10, 5, 0, 4, 4, RED));
    b.push(brick(-10, 8, 0, 1, 1, RED), win(-9, 8, 0, 3), win(-8, 8, 0, 3), brick(-7, 8, 0, 1, 1, RED));
    b.push(brick(-10, 8, 3, 1, 1, RED), win(-9, 8, 3, 0), win(-8, 8, 3, 0), brick(-7, 8, 3, 1, 1, RED));
    b.push(brick(-10, 8, 1, 4, 2, CREAM), brick(-10, 11, 1, 4, 2, CREAM));
    b.push(brick(-10, 11, 0, 1, 1, RED), brick(-7, 11, 0, 1, 1, RED), brick(-10, 11, 3, 1, 1, RED), brick(-7, 11, 3, 1, 1, RED));
    b.push(plate(-10, 14, 0, 4, 4, DRED));
    return b;
  }

  // ---------- 直升机（机头朝 +x）：圆润机舱 + 顶部四叶主旋翼 + 细长尾梁 + 尾桨 + 起落橇 ----------
  function helicopter() {
    const b = [];
    // ---- 起落橇：两根长橇板（x=-1..10）+ 六对立柱撑到机腹 ----
    for (const z of [0, 3]) b.push(plate(-2, 0, z, 6, 1, DGRAY), plate(4, 0, z, 8, 1, DGRAY));
    for (const x of [0, 2, 4, 6, 8, 10]) for (const z of [0, 2]) b.push(plate(x, 1, z, 1, 2, DGRAY), plate(x, 2, z, 1, 2, DGRAY));
    // ---- 机舱：12 格长、4 格宽；下段（y=3..5）白色 ----
    for (const x of [0, 4]) b.push(brick(x, 3, 0, 4, 1, BLUE), brick(x, 3, 3, 4, 1, BLUE), brick(x, 3, 1, 4, 2, WHITE));
    b.push(brick(8, 3, 0, 2, 1, BLUE), brick(8, 3, 3, 2, 1, BLUE), brick(8, 3, 1, 2, 2, WHITE));
    b.push(brick(10, 3, 0, 2, 4, LBLUE));                                 // 机头下巴也是整片玻璃
    // 上段（y=6..8）：白色，最前面两格是整面浅蓝挡风玻璃
    for (const x of [0, 4]) b.push(brick(x, 6, 0, 4, 4, WHITE));
    b.push(brick(8, 6, 0, 2, 4, WHITE));
    b.push(brick(10, 6, 0, 2, 4, LBLUE));
    // 舱顶：收成 2 格宽的一条脊，前后各一片斜面把顶盖收圆
    b.push(slope(0, 9, 1, 1, 2, WHITE, 2));
    b.push(brick(1, 9, 1, 4, 2, WHITE), brick(5, 9, 1, 4, 2, WHITE), brick(9, 9, 1, 2, 2, WHITE));
    b.push(slope(11, 9, 1, 1, 2, WHITE, 0));
    // ---- 主旋翼：2x2 桅杆 + 十字四叶（一层层往外铺，每片都压着下一层）----
    b.push(brick(5, 12, 1, 2, 2, DGRAY));
    b.push(plate(3, 15, 1, 4, 2, BLACK));
    b.push(plate(1, 16, 1, 4, 2, BLACK), plate(5, 16, 1, 4, 2, BLACK));
    b.push(plate(-1, 17, 1, 4, 2, BLACK), plate(7, 17, 1, 4, 2, BLACK), plate(3, 17, 1, 4, 2, BLACK));
    b.push(plate(4, 18, -1, 2, 4, BLACK));
    b.push(plate(4, 19, -3, 2, 4, BLACK), plate(4, 19, 1, 2, 4, BLACK));
    b.push(plate(4, 20, 1, 2, 2, DGRAY));
    // ---- 尾梁：1 格宽、1 砖高，从机尾往后伸；三根落地立柱托住 ----
    b.push(brick(-6, 6, 1, 2, 1, WHITE), brick(-4, 6, 1, 2, 1, WHITE), brick(-2, 6, 1, 2, 1, WHITE));
    for (const x of [-6, -4, -2]) b.push(brick(x, 0, 1, 1, 1, DGRAY), brick(x, 3, 1, 1, 1, DGRAY));
    // ---- 垂尾 + 尾桨（竖着的两叶，在 x=-7 这一片里）----
    b.push(brick(-7, 0, 1, 1, 1, DGRAY), brick(-7, 3, 1, 1, 1, DGRAY));
    b.push(brick(-7, 6, 1, 1, 1, BLUE), brick(-7, 9, 1, 1, 1, BLUE));
    b.push(plate(-7, 12, 1, 1, 2, DGRAY), plate(-7, 13, 0, 1, 4, DGRAY), plate(-7, 14, 1, 1, 2, DGRAY));
    return b;
  }

  // ---------- 消防车（车头朝 +x：长车身 + 白色腰线 + 车顶云梯，三轴六轮） ----------
  function firetruck() {
    const b = [];
    const wheelY = (x, y, z) => ({ x, y, z, w: 2, d: 1, h: 5, ci: BLACK, shape: 'wheel', dir: 1 });
    for (const [x, z] of [[0, -1], [0, 4], [4, -1], [4, 4], [8, -1], [8, 4]]) b.push(wheelY(x, 0, z));
    for (const x of [0, 4, 8]) b.push(brick(x, 0, 0, 2, 4, DGRAY));        // 三根车轴
    tileP(b, 0, 0, 12, 4, 3, GRAY, 4, 4);                                 // 底板
    tileP(b, 0, 0, 12, 4, 4, GRAY, 4, 4);
    b.push(brick(0, 5, 0, 4, 4, RED), brick(4, 5, 0, 4, 4, RED), brick(8, 5, 0, 4, 4, RED));   // 底盘
    tileP(b, 0, 0, 12, 4, 8, WHITE, 4, 4);                                                      // 白色腰线
    // 设备箱（车尾 x=0..7）
    b.push(brick(0, 9, 0, 4, 4, RED), brick(4, 9, 0, 4, 4, RED));
    b.push(brick(0, 12, 0, 4, 4, RED), brick(4, 12, 0, 4, 4, RED));
    tileP(b, 0, 0, 8, 4, 15, GRAY, 4, 4);
    // 驾驶室（x=8..11）：侧窗一层、前挡风两砖高，白色车顶
    b.push(brick(8, 9, 0, 1, 1, RED), brick(9, 9, 0, 2, 1, LBLUE), brick(11, 9, 0, 1, 1, RED));
    b.push(brick(8, 9, 3, 1, 1, RED), brick(9, 9, 3, 2, 1, LBLUE), brick(11, 9, 3, 1, 1, RED));
    b.push(brick(8, 9, 1, 3, 2, RED), brick(11, 9, 1, 1, 2, LBLUE));
    b.push(brick(8, 12, 0, 4, 1, RED), brick(8, 12, 3, 4, 1, RED), brick(8, 12, 1, 3, 2, RED), brick(11, 12, 1, 1, 2, LBLUE));
    b.push(brick(8, 15, 0, 4, 4, RED));
    b.push(plate(8, 18, 0, 4, 4, WHITE));                                  // 白色车顶
    b.push(round(9, 19, 1, RED), round(10, 19, 1, RED), round(9, 19, 2, BLUE), round(10, 19, 2, BLUE)); // 红蓝警灯条
    // 云梯：箱顶先铺一块深灰转台，再两条白色导轨逐级向后上方抬升，中间 1x4 横档
    b.push(plate(0, 16, 0, 4, 4, DGRAY), plate(4, 16, 0, 4, 4, DGRAY));
    for (let i = 0; i < 6; i++) {
      const x = 4 - i, y = 17 + i;
      b.push(plate(x, y, 0, 2, 1, WHITE), plate(x, y, 3, 2, 1, WHITE));
      b.push(plate(x + 1, y + 1, 0, 1, 4, WHITE));
    }
    b.push(plate(-1, 23, 0, 1, 4, DGRAY));                                 // 云梯顶端的平台
    b.push(round(-1, 24, 1, DGRAY), round(-1, 27, 1, DGRAY), roundPlate(-1, 30, 1, DGRAY));  // 水炮
    // 前后保险杠 + 前灯
    b.push(brick(12, 0, 0, 1, 4, GRAY), plate(12, 3, 0, 1, 4, GRAY), plate(12, 4, 0, 1, 4, GRAY));
    b.push(roundPlate(12, 5, 0, YELLOW), roundPlate(12, 5, 3, YELLOW));
    b.push(brick(-1, 0, 0, 1, 4, GRAY), plate(-1, 3, 0, 1, 4, GRAY), plate(-1, 4, 0, 1, 4, GRAY));
    return b;
  }

  // ---------- 金字塔（12 格见方的沙色台阶，每一层的台阶面上铺一圈斜面，从下往上一圈比一圈小） ----------
  function pyramid() {
    const b = [];
    const W = 14, N = 6;                                       // 6 级，底 14 格见方
    for (let i = 0; i < N; i++) {
      const lo = i, hi = W - i, y = i * 3;
      tile(b, lo, lo, hi - lo, hi - lo, y, TAN, 4, 4);
      if (i >= 4) continue;                                    // 顶上两级太小，不铺斜面
      const yy = y + 3;                                        // 这一级的台面：围着下一级铺一圈斜面
      for (let x = lo; x < hi; x++) b.push(slope(x, yy, lo, 1, 1, CREAM, 3), slope(x, yy, hi - 1, 1, 1, CREAM, 1));
      for (let z = lo + 1; z < hi - 1; z++) b.push(slope(lo, yy, z, 1, 1, CREAM, 2), slope(hi - 1, yy, z, 1, 1, CREAM, 0));
    }
    // 正面一条爬上去的深色台阶，底下是黑色的门洞
    for (let i = 1; i < N; i++) b.push(brick(6, i * 3, W - i + 1, 2, 2, DBROWN));
    b.push(brick(6, 0, W, 2, 2, BLACK));
    // 顶上的神庙：金色小方台 + 尖顶
    b.push(brick(6, 18, 6, 2, 2, GOLD), brick(6, 21, 6, 2, 2, GOLD));
    for (const x of [6, 7]) for (const z of [6, 7]) b.push({ x, y: 24, z, w: 1, d: 1, h: 3, ci: GOLD, shape: 'cone' });
    return b;
  }

  // ---------- 机器人（面朝 +x：身体 x=1..5、z=1..2，两条手臂 x=0 / x=6，两条腿 x=1..2 / x=4..5 中间留缝） ----------
  // 手臂从 y=8 起才贴到身体侧面，为了不让它悬空，手臂下面各有一根从地面到 y=6 的细柱，手（圆板）收在 y=7
  function robot() {
    const b = [];
    // 腿：两条 2x2 的深灰方柱，中间留一格缝；脚往前伸一格
    for (const x of [1, 5]) {
      b.push(brick(x, 0, 1, 2, 2, DGRAY), brick(x, 3, 1, 2, 2, DGRAY), plate(x, 6, 1, 2, 2, LBLUE));
      b.push(plate(x, 0, 3, 2, 1, BLACK));
    }
    // 髋：一块横板跨过两条腿，两头各往外伸一格，托住两条手臂
    b.push(plate(0, 7, 1, 2, 2, LBLUE), plate(2, 7, 1, 4, 2, LBLUE), plate(6, 7, 1, 2, 2, LBLUE));
    // 身体：6 宽 2 深的蓝壳，三层砖高；胸前一块黄面板
    b.push(brick(2, 8, 1, 4, 1, LBLUE), brick(1, 8, 1, 1, 2, LBLUE), brick(6, 8, 1, 1, 2, LBLUE), brick(2, 8, 2, 4, 1, LBLUE));
    b.push(brick(2, 11, 1, 4, 1, LBLUE), brick(2, 11, 2, 2, 1, YELLOW));
    b.push(brick(1, 11, 2, 1, 1, LBLUE), brick(5, 11, 2, 1, 1, LBLUE), brick(4, 11, 2, 1, 1, LBLUE));
    b.push(brick(1, 14, 1, 6, 2, LBLUE));
    // 手臂：贴着身体两侧、往后错一格（侧影能看出是两条独立的手臂），手（黑）在下面、肩上扣黄圆板
    for (const x of [0, 7]) {
      b.push(brick(x, 8, 0, 1, 2, BLACK), brick(x, 11, 0, 1, 2, LBLUE), brick(x, 14, 0, 1, 2, LBLUE));
      b.push(roundPlate(x, 17, 0, YELLOW), roundPlate(x, 17, 1, YELLOW));
    }
    // 头：3 宽 2 深的白色方块，正面上方两颗黑眼睛 + 一根红天线
    b.push(brick(2, 17, 1, 3, 1, WHITE), brick(2, 17, 2, 3, 1, WHITE));
    b.push(brick(2, 20, 1, 3, 1, WHITE), brick(4, 20, 2, 1, 1, BLACK), brick(2, 20, 2, 1, 1, BLACK), brick(3, 20, 2, 1, 1, WHITE));
    b.push(plate(4, 23, 1, 1, 1, WHITE), plate(2, 23, 1, 1, 1, WHITE), round(3, 23, 1, RED), round(3, 26, 1, RED));
    return b;
  }

  // ---------- 风车（门朝 +z：深棕塔身 + 正面格架白风轮 + 白叶出头） ----------
  function windmill() {
    const b = [];
    const lat = (x, y, z, len, ci) => b.push({ x, y, z, w: len, d: 1, h: 3, ci, shape: 'lattice', dir: 0 });
    for (let i = 0; i < 8; i++) {                                   // 下段 6x6（4 块砖），上段 4x4（4 块砖），正面都在 z=5
      const y = i * 3, ci = i === 0 ? DGRAY : DBROWN;
      if (i < 4) {
        b.push(brick(0, y, 0, 6, 4, ci), brick(0, y, 4, 6, 1, ci));  // 里侧
        b.push(brick(2, y, 5, 2, 1, WHITE));                        // 正中的下叶片：一条白墙
        if (i < 3) b.push(brick(0, y, 5, 1, 1, ci), brick(4, y, 5, 2, 1, ci));   // 门洞左边 + 右边
        else b.push(brick(0, y, 5, 2, 1, ci), brick(4, y, 5, 2, 1, ci));          // 门洞上面补满
      } else {
        b.push(brick(1, y, 2, 4, 2, ci), brick(1, y, 4, 4, 1, ci));   // 4x4 段的里侧
        b.push(brick(1, y, 5, 1, 1, ci), brick(2, y, 5, 2, 1, WHITE), brick(4, y, 5, 1, 1, ci));
      }
    }
    b.push({ x: 1, y: 0, z: 5, w: 1, d: 1, h: 9, ci: DBROWN, shape: 'door', dir: 0 });
    // 风轮：两道格架横叶（下短上长，像张开的帆）+ 轴心 + 上叶
    lat(-1, 24, 5, 4, WHITE); lat(3, 24, 5, 4, WHITE);
    lat(-3, 27, 5, 4, WHITE); lat(1, 27, 5, 4, WHITE); lat(5, 27, 5, 4, WHITE);
    b.push(brick(2, 30, 5, 2, 1, DGRAY));
    b.push(brick(2, 33, 5, 2, 1, WHITE), brick(2, 36, 5, 2, 1, WHITE), plate(2, 39, 5, 2, 1, WHITE));
    b.push(plate(1, 0, 6, 1, 1, GRAY));                             // 门口石板
    b.push(round(0, 0, 6, LGREEN), roundPlate(0, 3, 6, LGREEN), round(4, 0, 6, LGREEN), roundPlate(4, 3, 6, LGREEN));
    b.push({ x: 5, y: 0, z: 6, w: 1, d: 1, h: 3, ci: RED, shape: 'flower' });
    return b;
  }


// ---------- 埃菲尔铁塔（按真塔比例：底座 14 格宽、高约 36 格；四条向内收的腿 + 铁艺格架 + 底层拱门 + 两层平台 + 天线） ----------
  function eiffel() {
    const b = [];
    const W = 14, IRON = DBROWN;                              // 真塔是"埃菲尔铁塔棕"
    const lat = (x, y, z, len, dir) => ({ x, y, z, w: dir % 2 === 0 ? len : 1, d: dir % 2 === 0 ? 1 : len, h: 3, ci: IRON, shape: 'lattice', dir });
    // 一段塔身：offsets 是每一层腿离外角的格数；腿往里挪的那一层用 2x2 的砖跨在新旧位置上；thick 里的层用 2x2 粗腿
    const legs = (offsets, y0, railAt, thick, col) => {
      offsets.forEach((o, k) => {
        const y = y0 + k * 3, prev = k > 0 ? offsets[k - 1] : o, step = o !== prev;
        const m = Math.min(o, prev), big = step || thick.includes(k), sz = big ? 2 : 1;
        const lo = big ? m : o, hi = big ? W - 2 - m : W - 1 - o;
        for (const [cx, cz] of [[lo, lo], [hi, lo], [lo, hi], [hi, hi]]) b.push(brick(cx, y, cz, sz, sz, col));
        if (railAt.includes(k)) {
          const inner = big ? m + 2 : o + 1, outer = big ? W - 3 - m : W - 2 - o;
          const fill = (place) => { let x = inner; while (x <= outer) { const len = Math.min(4, outer - x + 1); if (len === 3) { place(x, 2); place(x + 2, 1); x += 3; } else { place(x, len); x += len; } } };
          for (const zz of [big ? m : o, big ? W - 1 - m : W - 1 - o]) fill((x, len) => b.push({ ...lat(x, y, zz, len, 0), ci: col }));
          for (const xx of [big ? m : o, big ? W - 1 - m : W - 1 - o]) fill((x, len) => b.push({ ...lat(xx, y, x, len, 1), ci: col }));
        }
      });
      return y0 + offsets.length * 3;
    };
    let y = 0;
    // 第一段（0～57m）：底部两层是粗腿 + 一圈拱门，往上腿一格一格往里收，腿之间是格架
    y = legs([0, 0, 1, 1, 2, 2, 3], y, [3, 4, 5, 6], [0, 1], IRON);   // 真塔下面深、上面浅
    for (const yy of [0, 3, 6]) for (let x = 2; x <= 10; x += 2) {
      b.push(arch(x, yy, 0, 2, 2, IRON, 0), arch(x, yy, W - 2, 2, 2, IRON, 0));
      if (x <= W - 6) b.push(arch(0, yy, x, 1, 2, IRON, 1), arch(W - 1, yy, x, 1, 2, IRON, 1));
    }
    tileP(b, 2, 2, 10, 10, y, GRAY, 4, 4);  y += 1;         // 第一层平台（57m），比腿宽出一圈
    // 第二段（57～115m）
    y = legs([3, 3, 4, 4, 5, 5], y, [0, 1, 2, 3, 4], [], IRON);
    b.push(plate(4, y, 4, 4, 4, GRAY), plate(8, y, 4, 2, 4, GRAY), plate(4, y, 8, 4, 2, GRAY), plate(8, y, 8, 2, 2, GRAY));  y += 1;   // 第二层平台（115m），凸出腿外一圈
    // 第三段（115～276m）：又高又直的一段，中途往里收一格
    const up = []; for (let k = 0; k < 18; k++) up.push(k < 11 ? 5 : 6);
    y = legs(up, y, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], [], IRON);
    b.push(plate(6, y, 6, 2, 2, GRAY));  y += 1;           // 顶层平台（276m）
    b.push(brick(6, y, 6, 2, 2, IRON), brick(6, y + 3, 6, 2, 2, IRON));  y += 6;   // 塔顶小屋
    for (const dy of [0, 3]) b.push(round(6, y + dy, 6, IRON));                       // 收到 1x1
    y += 6;
    b.push({ x: 6, y, z: 6, w: 1, d: 1, h: 3, ci: IRON, shape: 'cone' }); y += 3;
    for (const dy of [0, 3, 6]) b.push(round(6, y + dy, 6, GRAY));                    // 细天线
    return b;
  }

  // ---------- 东方明珠（宽底座斜撑三脚架 + 巨型下球 + 三柱 + 中型上球 + 太空舱 + 塔尖） ----------
  function pearl() {
    const b = [];
    // 1. 广场：八角形的底盘（两层薄板）
    slab(b, 0, octCells(0, 0, 11, 11), DGRAY, 1);
    slab(b, 1, boxCells(2, 2, 7, 7), DGRAY, 1);
    // 2. 三条斜着往里收的巨柱（每步只挪一格，块块都压在下面的柱子上）
    b.push(brick(1, 2, 2, 2, 1, GRAY), brick(1, 5, 2, 2, 1, GRAY), brick(2, 8, 2, 1, 2, GRAY), brick(2, 11, 3, 2, 1, GRAY), brick(3, 14, 3, 1, 2, GRAY));
    b.push(brick(6, 2, 2, 2, 1, GRAY), brick(6, 5, 2, 2, 1, GRAY), brick(6, 8, 2, 1, 2, GRAY), brick(5, 11, 3, 2, 1, GRAY), brick(5, 14, 3, 1, 2, GRAY));
    b.push(brick(4, 2, 6, 1, 2, GRAY), brick(4, 5, 5, 1, 2, GRAY), brick(4, 8, 5, 1, 2, GRAY), brick(4, 11, 4, 1, 2, GRAY), brick(4, 14, 4, 1, 1, GRAY));
    // 3. 三根柱顶连成的小托盘
    slab(b, 17, boxCells(3, 3, 3, 3), GRAY, 1);
    // 4. 标志性的大下球：一层层往外撑、再往里收，四角切掉，整个轮廓就是个球
    slab(b, 18, boxCells(3, 3, 3, 3), PINK, 3);
    slab(b, 21, octCells(2, 2, 5, 5), PINK, 3);
    slab(b, 24, octCells(1, 1, 7, 7), PINK, 3);
    slab(b, 27, octCells(1, 1, 7, 7), WHITE, 3);                 // 白色观光带
    slab(b, 30, octCells(2, 2, 5, 5), PINK, 3);
    slab(b, 33, boxCells(3, 3, 3, 3), PINK, 3);
    // 5. 中段：一根方柱把两个球串起来
    slab(b, 36, boxCells(3, 3, 3, 3), GRAY, 3);
    slab(b, 39, boxCells(3, 3, 3, 3), GRAY, 3);
    // 6. 上球（明显比下球小）+ 太空舱 + 细长天线
    slab(b, 42, boxCells(3, 3, 3, 3), PINK, 3);
    slab(b, 45, boxCells(3, 3, 3, 3), PINK, 3);
    slab(b, 48, boxCells(3, 3, 3, 3), WHITE, 1);
    slab(b, 49, boxCells(3, 3, 3, 3), PINK, 3);
    slab(b, 52, boxCells(4, 4, 2, 2), PINK, 3);
    b.push(round(4, 55, 4, GRAY), round(4, 58, 4, PINK));         // 太空舱
    for (const dy of [0, 3, 6, 9, 12]) b.push(round(4, 61 + dy, 4, WHITE));
    b.push(roundPlate(4, 76, 4, RED), roundPlate(4, 77, 4, RED));
    return b;
  }

  // ---------- 悉尼歌剧院（弧形斜面拼的贝壳屋顶，两到四级高） ----------
  function opera() {
    const b = [];
    // 米色台基（歌剧院的广场），两层薄板
    slab(b, 0, boxCells(0, 0, 26, 7), TAN, 1);
    slab(b, 1, boxCells(0, 0, 26, 7), TAN, 1);
    // 一排长砖（宽边只能是 1/2/4/6/8 这些合法规格）
    const row = (x, y, z, len, d, ci) => {
      let i = 0;
      while (i < len) {
        const rem = len - i, c = rem >= 8 ? 8 : rem >= 6 ? 6 : rem >= 4 ? 4 : rem >= 2 ? 2 : 1;
        b.push(brick(x + i, y, z, c, d, ci));
        i += c;
      }
    };
    // 一片帆：薄薄的一片白色斜帆，一层只收一格、往一边斜上去，顶端收成一道尖
    const sail = (x0, z0, len, d, lean, y0) => {
      let x = x0, L = len, y = y0, k = 0;
      while (L > 0) {
        row(x, y, z0, L, d, WHITE);
        if (lean > 0) { x += 1; L -= 1; } else L -= 1;      // 斜的方向：往右倒 / 往左倒
        y += 3;
        k++;
      }
    };
    sail(1, 0, 7, 1, 1, 2);        // 最前面一片矮的
    sail(9, 2, 9, 2, 1, 2);        // 一片双层的（看着厚一点）
    sail(3, 1, 6, 1, -1, 2);       // 往另一边倒的小帆
    sail(15, 4, 11, 2, 1, 2);      // 中间最高的一片
    sail(18, 6, 6, 1, -1, 2);      // 后面一片往左倒的
    return b;
  }

  // ---------- 大本钟（底座 + 带窗户的方塔 + 钟面 + 圆锥尖顶） ----------
  function bigben() {
    const b = [];
    // 底座：7x7 两层台阶，正面一扇拱门
    slab(b, 0, boxCells(0, 0, 7, 7), TAN, 3);
    slab(b, 3, boxCells(0, 0, 7, 7), TAN, 3);
    b.push(arch(2, 0, 7, 2, 1, TAN, 0));
    // 塔身：5x5 的实心方塔（米色），四面中间各嵌一块白窗
    const wall = (y) => {
      b.push(brick(2, y, 2, 3, 3, TAN));                                   // 芯
      for (const z of [1, 5]) {
        b.push(brick(1, y, z, 1, 1, TAN), brick(5, y, z, 1, 1, TAN));
        b.push(brick(2, y, z, 2, 1, WHITE), brick(4, y, z, 1, 1, TAN));    // 白窗偏一边，砖缝才对得开
      }
      b.push(brick(1, y, 2, 1, 2, TAN), brick(1, y, 4, 1, 1, WHITE));      // 侧面：一截米色 + 一扇小窗
      b.push(brick(5, y, 2, 1, 2, TAN), brick(5, y, 4, 1, 1, WHITE));
    };
    for (const y of [6, 9, 12, 15]) wall(y);
    // 钟楼：四面各一个 3x3 的黑钟面，最后一层正中一颗白点
    for (let i = 0; i < 3; i++) {
      const y = 18 + i * 3, dot = i === 2;
      b.push(brick(2, y, 2, 3, 3, WHITE));                                 // 芯
      for (const z of [1, 5]) {
        b.push(brick(1, y, z, 1, 1, WHITE), brick(5, y, z, 1, 1, WHITE));
        if (dot) b.push(brick(2, y, z, 1, 1, BLACK), brick(3, y, z, 1, 1, WHITE), brick(4, y, z, 1, 1, BLACK));
        else b.push(brick(2, y, z, 3, 1, BLACK));
      }
      if (dot) {
        b.push(brick(1, y, 2, 1, 1, BLACK), brick(1, y, 3, 1, 1, WHITE), brick(1, y, 4, 1, 1, BLACK));
        b.push(brick(5, y, 2, 1, 1, BLACK), brick(5, y, 3, 1, 1, WHITE), brick(5, y, 4, 1, 1, BLACK));
      } else {
        b.push(brick(1, y, 2, 1, 3, BLACK), brick(5, y, 2, 1, 3, BLACK));
      }
    }
    // 檐口 + 深绿色的方尖顶 + 金色顶针
    slab(b, 27, boxCells(0, 0, 7, 7), WHITE, 1);
    slab(b, 28, octCells(1, 1, 5, 5), DGREEN, 3);
    slab(b, 31, boxCells(2, 2, 3, 3), DGREEN, 3);
    slab(b, 34, boxCells(3, 3, 2, 2), DGREEN, 3);
    for (const x of [3, 4]) for (const z of [3, 4]) b.push({ x, y: 37, z, w: 1, d: 1, h: 3, ci: DGREEN, shape: 'cone' });
    b.push(round(4, 40, 4, GOLD));
    b.push({ x: 4, y: 43, z: 4, w: 1, d: 1, h: 3, ci: GOLD, shape: 'cone' });
    return b;
  }

  // 弹珠机关：出球口 → 三段斜坡 → 一排多米诺 → 终点靶（搭好后选中「球」点出球口，或按「放球」）
  function marbleRun() {
    const b = [];
    for (let y = 0; y < 9; y += 3) b.push(brick(0, y, 4, 2, 2, BLUE));                 // 柱子
    b.push({ x: 0, y: 9, z: 4, w: 2, d: 2, h: 3, ci: YELLOW, shape: 'feeder', dir: 0 }); // 出球口：朝 +x 吐球
    for (const [x, y, n] of [[2, 9, 3], [4, 6, 2], [6, 3, 1]]) {                      // 三段斜坡逐级下降，下面用砖撑住
      for (let i = 0; i < n; i++) b.push(brick(x, i * 3, 4, 2, 2, GRAY));
      b.push(slope(x, y, 4, 2, 2, ORANGE, 0));
    }
    b.push(slope(8, 0, 4, 2, 2, ORANGE, 0));
    for (let x = 11; x <= 14; x++) b.push({ x, y: 0, z: 4, w: 1, d: 1, h: 6, ci: WHITE, shape: 'domino', dir: 0 });   // 一排多米诺
    b.push({ x: 15, y: 0, z: 4, w: 2, d: 2, h: 1, ci: WHITE, shape: 'target' });        // 终点靶
    return b;
  }

  const list = [
    { id: 'marble', name: '弹珠机关', cat: '游乐', build: marbleRun, groups: 2 },   // 主体（柱子+斜坡）+ 平地上相邻的一排骨牌和终点靶
    { id: 'duck', name: '小黄鸭', cat: '动物', build: duck },
    { id: 'dog', name: '柴犬', cat: '动物', build: dog },
    { id: 'tree', name: '大树花园', cat: '自然', build: tree, groups: 5 },   // 主树 + 4 棵独立的小树
    { id: 'car', name: '小轿车', cat: '交通', build: car },
    { id: 'rocket', name: '小火箭', cat: '交通', build: rocket },
    { id: 'playground', name: '滑梯乐园', cat: '游乐', build: playground, groups: 4 },   // 主体 + 独立的灌木
    { id: 'station', name: '火车站', cat: '交通', build: station },
    { id: 'villa', name: '小别墅', cat: '建筑', build: villa },
    { id: 'castle', name: '城堡', cat: '建筑', build: castle },
    { id: 'sailboat', name: '帆船', cat: '交通', build: sailboat },
    { id: 'airplane', name: '飞机', cat: '交通', build: airplane },
    { id: 'train', name: '蒸汽小火车', cat: '交通', build: train },
    { id: 'trex', name: '霸王龙', cat: '动物', build: trex },
    { id: 'carousel', name: '旋转木马', cat: '游乐', build: carousel },
    { id: 'lighthouse', name: '灯塔', cat: '建筑', build: lighthouse },
    { id: 'helicopter', name: '直升机', cat: '交通', build: helicopter, diff: 3 },
    { id: 'firetruck', name: '消防车', cat: '交通', build: firetruck, diff: 3 },
    { id: 'pyramid', name: '金字塔', cat: '地标', build: pyramid, diff: 2 },
    { id: 'robot', name: '机器人', cat: '科幻', build: robot, diff: 3 },
    { id: 'windmill', name: '风车', cat: '建筑', build: windmill, diff: 3 },
    { id: 'eiffel', name: '埃菲尔铁塔', cat: '地标', build: eiffel },
    { id: 'pearl', name: '东方明珠', cat: '地标', build: pearl },
    { id: 'opera', name: '悉尼歌剧院', cat: '地标', build: opera },
    { id: 'bigben', name: '大本钟', cat: '地标', build: bigben },
  ];
  for (const m of list) {
    m.bricks = center(m.build());
    delete m.build;
    if (m.diff === undefined) m.diff = m.bricks.length <= 35 ? 1 : m.bricks.length <= 70 ? 2 : 3;   // 没手动指定难度的，按积木数算
  }
  return list;
})();
