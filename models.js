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

  // ---------- 小黄鸭（朝 +x） ----------
  function duck() {
    const b = [];
    tile(b, 1, 0, 8, 6, 0, YELLOW, 2, 3);                    // 脚上一层收窄（只在前后收，这样上面每一块砖都有一半以上压在它上面）
    tile(b, 0, 0, 10, 6, 3, YELLOW, 2, 3);                   // 身体
    tile(b, 0, 0, 10, 6, 6, YELLOW, 2, 3);
    tile(b, 1, 1, 9, 4, 9, YELLOW, 2, 4);                    // 背
    b.push(slope(0, 9, 2, 1, 2, YELLOW, 2));                 // 翘起的尾巴
    b.push(brick(5, 12, 1, 4, 1, YELLOW), brick(5, 12, 4, 4, 1, YELLOW), brick(5, 12, 2, 2, 2, YELLOW), brick(7, 12, 2, 2, 2, YELLOW)); // 头的底座
    b.push(slope(9, 12, 2, 1, 2, ORANGE, 0));                // 嘴：从底座前面伸出去
    b.push(brick(5, 15, 2, 2, 2, YELLOW), brick(7, 15, 2, 2, 2, YELLOW));  // 头
    for (const z of [1, 4]) {                                // 头两侧：眼睛是黑砖
      b.push(brick(5, 15, z, 1, 1, YELLOW), brick(6, 15, z, 2, 1, YELLOW), brick(8, 15, z, 1, 1, BLACK));
    }
    for (let x = 5; x <= 7; x++) b.push(brick(x, 18, 2, 1, 2, YELLOW));   // 头顶
    b.push(slope(8, 18, 2, 1, 2, YELLOW, 0));                // 额头往前收
    for (let x = 5; x <= 8; x++) { b.push(slope(x, 18, 1, 1, 1, YELLOW, 3)); b.push(slope(x, 18, 4, 1, 1, YELLOW, 1)); } // 头顶两侧收圆
    b.push(plate(1, 12, 1, 4, 1, WHITE), plate(1, 12, 4, 4, 1, WHITE));   // 翅膀
    b.push(plate(2, 0, -2, 2, 2, ORANGE), plate(2, 0, 6, 2, 2, ORANGE));  // 脚蹼
    return b;
  }

  // ---------- 柴犬（坐姿，朝 +x） ----------
  function dog() {
    const b = [];
    tile(b, 0, 0, 6, 6, 0, ORANGE, 2, 6);                    // 后腿/屁股
    tile(b, 0, 0, 6, 6, 3, ORANGE, 2, 6);
    tile(b, 0, 1, 6, 4, 6, ORANGE, 2, 4);
    for (const y of [9, 12, 15]) {                           // 直立的胸：前面是奶白色
      b.push(brick(3, y, 1, 2, 4, ORANGE), brick(5, y, 1, 2, 4, CREAM), brick(7, y, 1, 2, 4, CREAM), brick(9, y, 1, 1, 4, CREAM));
    }
    for (const z of [1, 4]) {                                // 前腿：白爪子
      b.push(brick(7, 0, z, 3, 1, CREAM), brick(7, 3, z, 3, 1, ORANGE), brick(7, 6, z, 3, 1, ORANGE));
    }
    b.push(brick(0, 9, 2, 1, 2, ORANGE), brick(0, 12, 2, 1, 2, ORANGE), slope(0, 15, 2, 1, 2, ORANGE, 2)); // 尾巴立在屁股上
    b.push(brick(4, 18, 2, 4, 2, ORANGE), brick(8, 18, 2, 1, 2, CREAM));  // 头下层
    for (const z of [1, 4]) b.push(brick(4, 18, z, 1, 1, ORANGE), brick(5, 18, z, 2, 1, ORANGE), brick(7, 18, z, 2, 1, CREAM)); // 奶白脸颊
    b.push(brick(9, 18, 2, 1, 2, CREAM), roundPlate(9, 21, 2, BLACK), roundPlate(9, 21, 3, BLACK)); // 吻部 + 黑鼻头
    b.push(brick(4, 21, 2, 4, 2, ORANGE), brick(8, 21, 2, 1, 2, ORANGE));  // 头上层
    for (const z of [1, 4]) b.push(brick(4, 21, z, 1, 1, ORANGE), brick(5, 21, z, 2, 1, ORANGE), brick(7, 21, z, 1, 1, BLACK), brick(8, 21, z, 1, 1, ORANGE)); // 眼睛
    b.push(brick(4, 24, 2, 1, 2, ORANGE));                   // 头顶
    for (let x = 5; x <= 7; x++) b.push(brick(x, 24, 2, 1, 2, ORANGE));
    b.push(slope(8, 24, 2, 1, 2, ORANGE, 0));                // 额头
    for (let x = 5; x <= 7; x++) { b.push(slope(x, 24, 1, 1, 1, ORANGE, 3)); b.push(slope(x, 24, 4, 1, 1, ORANGE, 1)); }
    for (const [z, dir] of [[1, 3], [4, 1]]) {               // 竖起的三角耳朵
      b.push(brick(4, 24, z, 1, 1, ORANGE), slope(4, 27, z, 1, 1, ORANGE, dir));
    }
    return b;
  }

  // ---------- 小别墅（门朝 +z） ----------
  function villa() {
    const b = [];
    const W = 10, D = 6, LAYERS = 4;
    const xs = range(0, W), zs = range(1, D - 1);
    const posts = new Set([0, W - 1]);
    for (let L = 0; L < LAYERS; L++) {
      const y = L * 3, odd = L % 2 === 1;
      const win = L >= 2 ? new Set([2, 3, 6, 7]) : new Set();
      const fb = (z) => (a, len, yy) => b.push(brick(a, yy, z, len, 1, posts.has(a) ? DBROWN : CREAM));
      wall(b, xs, L <= 1 ? new Set([4, 5]) : win, posts, y, fb(D - 1), odd, 4);
      wall(b, xs, win, posts, y, fb(0), odd, 4);
      const sideOpen = L >= 2 ? new Set([2, 3]) : new Set();
      wall(b, zs, sideOpen, new Set(), y, (a, len, yy) => b.push(brick(0, yy, a, 1, len, CREAM)), odd, 4);
      wall(b, zs, sideOpen, new Set(), y, (a, len, yy) => b.push(brick(W - 1, yy, a, 1, len, CREAM)), odd, 4);
    }
    b.push(brick(4, 0, D - 1, 2, 1, DBROWN), brick(4, 3, D - 1, 2, 1, DBROWN));   // 门
    for (const x of [2, 6]) {                                                          // 前后窗
      b.push(brick(x, 6, D - 1, 2, 1, LBLUE), brick(x, 9, D - 1, 2, 1, LBLUE));
      b.push(brick(x, 6, 0, 2, 1, LBLUE), brick(x, 9, 0, 2, 1, LBLUE));
    }
    for (const x of [0, W - 1]) b.push(brick(x, 6, 2, 1, 2, LBLUE), brick(x, 9, 2, 1, 2, LBLUE)); // 侧窗
    // 人字屋顶：底层斜面压在墙上，上面一层压在"阁楼楼板"上；楼板两端搭在山墙上
    const ry = LAYERS * 3;
    const row = (z0, y, dir) => { b.push(slope(0, y, z0, 4, 2, DRED, dir), slope(4, y, z0, 4, 2, DRED, dir), slope(8, y, z0, 2, 2, DRED, dir)); };
    row(-1, ry, 3); row(D - 1, ry, 1);
    // 第二层屋顶在烟囱位置 (x6-7, z2-3) 留一个 2x2 的洞，其余照常铺
    b.push(slope(0, ry + 3, 1, 4, 2, DRED, 3), slope(4, ry + 3, 1, 2, 2, DRED, 3), slope(8, ry + 3, 1, 2, 2, DRED, 3));
    b.push(slope(0, ry + 3, 3, 4, 2, DRED, 1), slope(4, ry + 3, 3, 2, 2, DRED, 1), slope(8, ry + 3, 3, 2, 2, DRED, 1));
    b.push(slope(6, ry + 3, 1, 2, 1, DRED, 3), slope(6, ry + 3, 4, 2, 1, DRED, 1));
    for (const cx of [2, 4, 6]) for (const y of [0, 3, 6, 9]) b.push(brick(cx, y, 1, 2, 4, CREAM)); // 屋里的柱子：三根 2x4 的粗柱子，把阁楼楼板稳稳托住
    tile(b, 0, 1, W, D - 2, ry, CREAM, 2, 4);                   // 阁楼楼板（奶白，山墙从两头看就是它）
    // 烟囱：从阁楼楼板往上砌，穿过屋顶的洞，高出屋脊两块
    for (let i = 0; i < 3; i++) b.push(brick(6, ry + 3 + i * 3, 2, 2, 2, DGRAY));
    b.push(plate(6, ry + 12, 2, 2, 2, DGRAY));
    b.push(plate(4, 0, D, 2, 1, GRAY), plate(4, 0, D + 1, 2, 1, GRAY));           // 门前台阶和小路
    b.push(round(1, 0, D, DGRAY), round(1, 3, D, DGRAY), roundPlate(1, 6, D, YELLOW)); // 路灯
    for (const x of [7, 8]) b.push(round(x, 0, D, LGREEN), roundPlate(x, 3, D, LGREEN)); // 灌木
    return b;
  }

  // ---------- 城堡（城门朝 +z） ----------
  function castle() {
    const b = [];
    const towers = [[0, 0], [9, 0], [0, 9], [9, 9]];
    for (const [tx, tz] of towers) {
      for (let L = 0; L < 4; L++) {
        const y = L * 3;
        if (L % 2 === 0) b.push(brick(tx, y, tz, 1, 3, GRAY), brick(tx + 1, y, tz, 2, 3, GRAY));
        else b.push(brick(tx, y, tz, 3, 1, GRAY), brick(tx, y, tz + 1, 3, 2, GRAY));
      }
      const ty = 12;
      for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) {    // 塔顶：一圈斜面 + 中间一块
        if (dx === 1 && dz === 1) { b.push(brick(tx + 1, ty, tz + 1, 1, 1, DRED)); continue; }
        const dir = dz === 0 ? 3 : dz === 2 ? 1 : dx === 0 ? 2 : 0;
        b.push(slope(tx + dx, ty, tz + dz, 1, 1, DRED, dir));
      }
      b.push(round(tx + 1, ty + 3, tz + 1, DRED), roundPlate(tx + 1, ty + 6, tz + 1, DRED));
    }
    const xs = range(3, 9);
    for (let L = 0; L < 3; L++) {
      const y = L * 3, odd = L % 2 === 1;
      wall(b, xs, L <= 1 ? new Set([5, 6]) : new Set(), new Set(), y, (a, len, yy) => b.push(brick(a, yy, 10, len, 1, GRAY)), odd, 2);
      wall(b, xs, new Set(), new Set(), y, (a, len, yy) => b.push(brick(a, yy, 1, len, 1, GRAY)), odd, 2);
      wall(b, xs, new Set(), new Set(), y, (a, len, yy) => b.push(brick(1, yy, a, 1, len, GRAY)), odd, 2);
      wall(b, xs, new Set(), new Set(), y, (a, len, yy) => b.push(brick(10, yy, a, 1, len, GRAY)), odd, 2);
    }
    for (const c of [3, 5, 7]) {                                                      // 城垛
      b.push(brick(c, 9, 10, 1, 1, GRAY), brick(c, 9, 1, 1, 1, GRAY));
      b.push(brick(1, 9, c, 1, 1, GRAY), brick(10, 9, c, 1, 1, GRAY));
    }
    b.push(brick(5, 0, 10, 2, 1, DBROWN), brick(5, 3, 10, 2, 1, DBROWN));            // 城门
    b.push(plate(3, 0, 11, 6, 1, GRAY));                                             // 门前石板
    return b;
  }

  // ---------- 小轿车（车头朝 +x） ----------
  function car() {
    const b = [];
    for (const [x, z] of [[1, 0], [1, 3], [5, 0], [5, 3]]) b.push(wheel(x, z));         // 四个立着的车轮，伸出车身两侧
    for (const x of [1, 5]) b.push(brick(x, 0, 1, 2, 2, DGRAY), plate(x, 3, 1, 2, 2, DGRAY), plate(x, 4, 1, 2, 2, DGRAY)); // 车轴：连接左右车轮，上面架车身
    b.push(brick(0, 5, 1, 4, 2, RED), brick(4, 5, 1, 4, 2, RED));                   // 车身（2 格宽，车轮露在外面）
    b.push(brick(0, 8, 1, 2, 2, RED));                                                // 后备箱盖
    b.push(slope(2, 8, 1, 1, 2, LBLUE, 2));                                           // 后挡风玻璃
    b.push(brick(3, 8, 1, 1, 2, LBLUE), brick(4, 8, 1, 1, 2, LBLUE));                 // 车窗
    b.push(slope(5, 8, 1, 1, 2, LBLUE, 0));                                           // 前挡风玻璃
    b.push(brick(6, 8, 1, 2, 2, RED));                                                // 引擎盖
    b.push(brick(3, 11, 1, 2, 2, RED));                                               // 车顶
    b.push(roundPlate(7, 11, 1, YELLOW), roundPlate(7, 11, 2, YELLOW));               // 前灯
    b.push(roundPlate(0, 11, 1, ORANGE), roundPlate(0, 11, 2, ORANGE));               // 尾灯
    b.push(plate(-1, 0, 1, 1, 2, GRAY), plate(0, 0, 1, 1, 2, GRAY));                  // 后保险杠 + 连接板
    b.push(plate(7, 0, 1, 1, 2, GRAY), plate(8, 0, 1, 1, 2, GRAY));                   // 连接板 + 前保险杠
    return b;
  }

  // ---------- 小火箭 ----------
  function rocket() {
    const b = [];
    b.push(slope(-1, 0, 1, 1, 2, RED, 2), slope(4, 0, 1, 1, 2, RED, 0), slope(1, 0, -1, 2, 1, RED, 3), slope(1, 0, 4, 2, 1, RED, 1)); // 尾翼
    tile(b, 0, 0, 4, 4, 0, WHITE, 2, 2);
    tile(b, 0, 0, 4, 4, 3, WHITE, 2, 2);
    b.push(brick(0, 6, 0, 2, 2, WHITE), brick(2, 6, 0, 2, 2, WHITE), brick(0, 6, 2, 2, 2, WHITE)); // 舷窗这一层：拆成小块
    b.push(brick(2, 6, 2, 1, 1, WHITE), brick(2, 6, 3, 1, 1, WHITE), brick(3, 6, 2, 1, 1, WHITE), round(3, 6, 3, LBLUE));
    tile(b, 0, 0, 4, 4, 9, RED, 2, 2);                                                // 红环
    tile(b, 0, 0, 4, 4, 12, WHITE, 2, 2);
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) {                         // 弹头底座：外圈斜面
      if (x === 0 || x === 3 || z === 0 || z === 3) {
        const dir = z === 0 ? 3 : z === 3 ? 1 : x === 0 ? 2 : 0;
        b.push(slope(x, 15, z, 1, 1, RED, dir));
      }
    }
    b.push(brick(1, 15, 1, 2, 2, RED), brick(1, 18, 1, 2, 2, RED));
    b.push(slope(1, 21, 1, 1, 1, RED, 3), slope(2, 21, 1, 1, 1, RED, 0), slope(1, 21, 2, 1, 1, RED, 2), slope(2, 21, 2, 1, 1, RED, 1)); // 尖头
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

  // ---------- 滑梯乐园 ----------
  function playground() {
    const b = [];
    tile(b, 0, 0, 2, 2, 0, BLUE, 2, 2);                    // 塔台
    tile(b, 0, 0, 2, 2, 3, BLUE, 2, 2);
    tile(b, 0, 0, 2, 2, 6, BLUE, 2, 2);
    b.push(plate(0, 9, 0, 2, 2, YELLOW));                  // 平台
    b.push(brick(0, 10, 0, 1, 1, YELLOW), brick(1, 10, 0, 1, 1, YELLOW)); // 平台后沿的扶手
    b.push(brick(-1, 0, 0, 1, 1, RED), brick(-2, 0, 0, 1, 1, RED), plate(-2, 3, 0, 2, 1, GRAY)); // 梯子：两根立柱 + 横档
    b.push(brick(-1, 4, 0, 1, 1, RED), brick(-2, 4, 0, 1, 1, RED), plate(-2, 7, 0, 2, 1, GRAY));
    b.push(brick(2, 0, 0, 2, 2, RED), brick(2, 3, 0, 2, 2, RED));   // 撑住第一段滑梯的柱子
    b.push(brick(6, 0, 0, 2, 2, RED));                            // 撑住第二段的柱子
    b.push(slideP(2, 6, 0, 4, 2, RED, 0), slideP(6, 3, 0, 4, 2, RED, 0), slideP(10, 0, 0, 4, 2, RED, 0)); // 三段滑梯逐级往下
    b.push(plate(14, 0, -1, 2, 4, TAN), plate(16, 0, -1, 2, 4, TAN));  // 沙坑
    b.push(round(14, 0, 3, LGREEN), roundPlate(14, 3, 3, LGREEN), round(16, 0, 3, LGREEN), roundPlate(16, 3, 3, LGREEN)); // 灌木
    b.push(round(0, 0, 4, GREEN), roundPlate(0, 3, 4, PINK));          // 花
    return b;
  }

  // ---------- 火车站 ----------
  function station() {
    const b = [];
    for (const x of [0, 4, 8]) { b.push(track(x, 0, 1, 4, 1, DGRAY, 0), track(x, 0, 5, 4, 1, DGRAY, 0)); } // 两条轨道
    tileP(b, 1, 2, 11, 3, 0, GRAY, 2, 3);                   // 站台
    tileP(b, 1, 2, 11, 3, 1, GRAY, 2, 3);
    for (const x of [0, 2, 4, 6, 8]) for (const z of [2, 4]) b.push(brick(x, 2, z, 2, 1, DGRAY), brick(x, 5, z, 2, 1, DGRAY));
    b.push(brick(10, 2, 2, 2, 1, DGRAY), brick(10, 5, 2, 2, 1, DGRAY)); // 柱子：2 格宽，前后各一排
    for (const x of [0, 2, 4, 6, 8, 10]) b.push(plate(x, 8, 2, 2, 3, DRED)); // 顶棚：一块块 2x3 的板，前后两排柱子各压住一行
    b.push(brick(0, 1, 1, 2, 1, RED), brick(2, 1, 1, 2, 1, RED), brick(0, 4, 1, 2, 1, BLUE), round(3, 4, 1, BLACK)); // 火车头
    b.push(brick(5, 1, 1, 2, 1, GREEN), brick(8, 1, 1, 2, 1, YELLOW)); // 车厢
    b.push(brick(2, 1, 5, 2, 1, ORANGE), brick(5, 1, 5, 2, 1, DGRAY), brick(8, 1, 5, 2, 1, ORANGE)); // 货车
    b.push(arch(10, 2, 3, 1, 2, DRED, 1), arch(10, 5, 3, 1, 2, DRED, 1));   // 站台出口拱门（两层高，顶住顶棚）
    b.push(round(11, 0, 0, DGRAY), roundPlate(11, 3, 0, GREEN)); // 信号灯
    return b;
  }


  // ---------- 帆船（船头朝 +x） ----------
  function sailboat() {
    const b = [];
    tile(b, -1, 0, 14, 4, 0, DRED, 2, 4);                  // 船底
    for (const x of [-1, 0]) b.push(slope(x, 3, 0, 1, 2, WHITE, 2), slope(x, 3, 2, 1, 2, WHITE, 2));   // 船尾两级收尖
    tile(b, 2, 0, 8, 4, 3, WHITE, 2, 4);                   // 船身
    for (const x of [10, 11]) b.push(slope(x, 3, 0, 1, 2, WHITE, 0), slope(x, 3, 2, 1, 2, WHITE, 0)); // 船头两级收尖
    tileP(b, 2, 0, 8, 4, 6, TAN, 2, 4);                    // 甲板
    b.push(brick(2, 7, 1, 2, 2, WHITE), plate(2, 10, 1, 2, 2, LBLUE));        // 船舱
    for (const y of [7, 10, 13, 16, 19]) b.push(round(6, y, 1, BROWN));       // 棕色木桅杆（和白帆形成对比）
    b.push(brick(7, 7, 1, 2, 1, WHITE), brick(7, 10, 1, 2, 1, WHITE), brick(7, 13, 1, 2, 1, WHITE), brick(7, 16, 1, 1, 1, WHITE)); // 主帆
    b.push(brick(4, 7, 1, 2, 1, WHITE), brick(4, 10, 1, 2, 1, WHITE), brick(4, 13, 1, 1, 1, WHITE)); // 前帆
    b.push(roundPlate(6, 22, 1, RED));                     // 小旗
    return b;
  }

  // ---------- 飞机（机头朝 +x） ----------
  function airplane() {
    const b = [];
    for (let x = 0; x < 12; x += 2) b.push(brick(x, 0, 1, 2, 2, WHITE));       // 机身（2 格宽）
    // 机翼：左右各伸出 3 格，紧贴机身两侧（机身占 z=1..2；左翼曾经离机身隔了一格，是断开的）
    b.push(brick(3, 0, -2, 4, 2, BLUE), brick(3, 0, 0, 4, 1, BLUE));           // 左机翼
    b.push(brick(3, 0, 3, 4, 1, BLUE), brick(3, 0, 4, 4, 2, BLUE));            // 右机翼
    b.push(brick(0, 0, -1, 2, 2, BLUE), brick(0, 0, 3, 2, 2, BLUE));           // 尾翼
    b.push(brick(0, 3, 1, 2, 2, WHITE), brick(2, 3, 1, 2, 2, WHITE), brick(4, 3, 1, 2, 2, WHITE)); // 机身上层
    b.push(brick(6, 3, 1, 2, 2, LBLUE));                     // 驾驶舱
    b.push(slope(8, 3, 1, 1, 2, LBLUE, 0), slope(9, 3, 1, 1, 2, WHITE, 0), slope(10, 3, 1, 1, 2, RED, 0)); // 机头收尖
    b.push(brick(0, 6, 1, 1, 1, RED), brick(0, 9, 1, 1, 1, RED), slope(0, 12, 1, 1, 1, RED, 2)); // 垂直尾翼
    b.push(plate(0, 3, -1, 2, 2, WHITE), plate(0, 3, 3, 2, 2, WHITE));         // 尾翼上面的板
    return b;
  }

  // ---------- 霸王龙（头朝 +x：强壮后腿、悬空长尾、小短手、张嘴露白牙） ----------
  function trex() {
    const b = [];
    // 头朝 +x。后腿把身体撑离地面，脖子往前上方探，大头张着嘴，尾巴往上翘——这是霸王龙的辨识点
    // 1. 粗壮的后腿（两条，z=1..2 和 z=4..5），三块砖高；脚掌往前伸
    for (const z of [1, 4]) {
      b.push(brick(2, 0, z, 2, 2, DGREEN), brick(2, 3, z, 2, 2, DGREEN), brick(2, 6, z, 2, 2, DGREEN));
      b.push(plate(4, 0, z, 2, 2, DGREEN));
    }
    // 2. 身体：骑在两条腿上，一层层往前、往后长出来
    b.push(brick(2, 9, 1, 2, 4, DGREEN));                        // 髋部（压在两条腿上）
    b.push(brick(1, 12, 1, 2, 4, DGREEN), brick(3, 12, 1, 2, 4, DGREEN));   // 肚子
    b.push(brick(4, 15, 1, 2, 4, CREAM), brick(0, 15, 2, 2, 2, DGREEN));    // 胸口（奶白色）+ 尾根
    // 3. 小短手：从胸口两侧往前伸出一块薄板
    for (const z of [1, 4]) b.push(plate(5, 18, z, 2, 1, LGREEN), roundPlate(6, 19, z, LGREEN));
    // 4. 尾巴：从尾根往后一格、往上一格地翘起来，越往后是一样的粗细（霸王龙的尾巴很粗）
    for (let i = 0; i < 5; i++) b.push(plate(-1 - i, 18 + i, 2, 2, 2, DGREEN));
    b.push(slope(-5, 23, 2, 2, 2, DGREEN, 2));
    // 5. 脖子：从胸口往前上方探
    b.push(brick(4, 18, 2, 2, 2, DGREEN), brick(5, 21, 2, 2, 2, DGREEN));
    // 6. 大头：下颌 + 上颌，中间留出张开的嘴，前面的牙是白色的
    b.push(brick(4, 24, 2, 2, 2, DGREEN), brick(6, 24, 2, 2, 2, DGREEN));    // 下颌
    b.push(brick(5, 27, 2, 2, 2, DGREEN));                                   // 上颌后半
    b.push(plate(7, 27, 2, 1, 1, WHITE), plate(7, 27, 3, 1, 1, WHITE));      // 露出来的白牙
    b.push(brick(5, 30, 2, 3, 2, DGREEN));                                   // 上颌（比下颌长，盖在牙上面）
    b.push(roundPlate(7, 33, 2, YELLOW), roundPlate(7, 33, 3, YELLOW));      // 黄色的眼睛
    b.push(slope(5, 33, 2, 1, 2, DGREEN, 0), slope(6, 33, 2, 1, 2, DGREEN, 0));   // 头顶往前收
    return b;
  }

  // ---------- 旋转木马 ----------
  function carousel() {
    const b = [];
    b.push(plate(0, 0, 0, 4, 4, RED));                         // 底盘
    const seats = [[0, 0, YELLOW, RED], [3, 0, PINK, WHITE], [0, 3, LBLUE, WHITE], [3, 3, LGREEN, WHITE]];
    for (const [x, z, c1, c2] of seats) b.push(round(x, 1, z, c1), roundPlate(x, 4, z, c2)); // 四个座位
    for (const y of [1, 4, 7, 10]) for (const x of [1, 2]) for (const z of [1, 2]) b.push(round(x, y, z, GRAY)); // 2x2 的柱子
    b.push(plate(1, 13, 0, 2, 4, BLUE), plate(0, 14, 1, 4, 2, BLUE));   // 柱子顶上先用薄板搭成一个十字，再放顶棚
    b.push(brick(0, 15, 0, 4, 4, BLUE));                       // 顶棚底
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) {  // 锥形顶：外圈斜面
      if (x === 0 || x === 3 || z === 0 || z === 3) {
        const dir = z === 0 ? 3 : z === 3 ? 1 : x === 0 ? 2 : 0;
        b.push(slope(x, 18, z, 1, 1, BLUE, dir));
      }
    }
    b.push(brick(1, 18, 1, 2, 2, BLUE));
    for (const x of [1, 2]) for (const z of [1, 2]) b.push(roundPlate(x, 21, z, WHITE));
    b.push(round(1, 22, 1, RED), roundPlate(1, 25, 1, YELLOW));
    return b;
  }

  // ---------- 灯塔（门朝 +z） ----------
  function lighthouse() {
    const b = [];
    b.push(brick(0, 0, 0, 2, 6, RED), brick(4, 0, 0, 2, 6, RED), brick(2, 0, 0, 2, 4, RED), brick(2, 0, 4, 2, 1, RED));
    b.push(brick(2, 0, 5, 2, 1, DBROWN));                      // 门
    b.push(brick(0, 3, 0, 2, 6, WHITE), brick(2, 3, 0, 2, 6, WHITE), brick(4, 3, 0, 2, 6, WHITE));
    b.push(brick(1, 6, 1, 4, 4, RED), brick(1, 9, 1, 4, 4, WHITE), brick(1, 12, 1, 4, 4, RED), brick(1, 15, 1, 4, 4, WHITE)); // 红白条纹
    b.push(brick(1, 18, 1, 4, 4, LBLUE), brick(1, 21, 1, 4, 4, DGRAY));   // 灯室 + 顶
    for (let x = 1; x < 5; x++) for (let z = 1; z < 5; z++) {  // 尖顶
      if (x === 1 || x === 4 || z === 1 || z === 4) {
        const dir = z === 1 ? 3 : z === 4 ? 1 : x === 1 ? 2 : 0;
        b.push(slope(x, 24, z, 1, 1, DGRAY, dir));
      }
    }
    b.push(brick(2, 24, 2, 2, 2, DGRAY), round(2, 27, 2, DGRAY), roundPlate(2, 30, 2, RED));
    b.push(plate(2, 0, 6, 2, 1, GRAY));                        // 门口台阶
    return b;
  }

  // ---------- 蒸汽小火车（车头朝 +x） ----------
  function train() {
    const b = [];
    for (const [x, z] of [[1, -1], [1, 4], [5, -1], [5, 4]]) b.push(wheel(x, z));         // 四个立着的车轮，伸出车架两侧
    for (const x of [1, 5]) b.push(brick(x, 0, 0, 2, 4, DGRAY), plate(x, 3, 0, 2, 4, DGRAY), plate(x, 4, 0, 2, 4, DGRAY)); // 车轴：连接左右车轮，上面架车架
    b.push(brick(0, 5, 0, 4, 4, RED), brick(4, 5, 0, 4, 4, RED));                   // 车架（架在车轴上）
    b.push(brick(0, 8, 0, 2, 4, BLUE));                                            // 驾驶室
    b.push(brick(0, 11, 0, 1, 4, BLUE), brick(1, 11, 0, 1, 4, LBLUE));               // 驾驶室上层，前面是窗
    b.push(plate(0, 14, 0, 2, 4, DGRAY));                                          // 驾驶室顶
    b.push(brick(2, 8, 0, 2, 4, GREEN), brick(4, 8, 0, 2, 4, GREEN));              // 锅炉
    b.push(slope(6, 8, 0, 1, 2, RED, 0), slope(6, 8, 2, 1, 2, RED, 0));            // 车头
    for (let x = 2; x <= 4; x++) for (const z of [1, 2]) b.push(round(x, 11, z, GREEN)); // 锅炉顶是圆的
    for (const y of [11, 14]) for (const z of [1, 2]) b.push(round(5, y, z, DGRAY)); // 烟囱
    return b;
  }

  // ---------- 直升机（机头朝 +x，尾梁朝 -x；机身白色 + 蓝色条纹） ----------
  function helicopter() {
    const b = [];
    const win = (x, y, z, dir) => ({ x, y, z, w: 1, d: 1, h: 6, ci: WHITE, shape: 'window', dir });
    // 起落橇：两条薄板落地（y=0，z=0 和 z=3，x=1..9），各用两根 1x2 立柱（x=2、x=7）从地面连到机腹
    for (const z of [0, 3]) b.push(plate(1, 0, z, 6, 1, DGRAY), plate(7, 0, z, 4, 1, DGRAY));
    for (const x of [1, 3, 5, 6, 8, 10]) for (const z of [0, 2]) b.push(plate(x, 1, z, 1, 2, DGRAY), plate(x, 2, z, 1, 2, DGRAY));   // 六根立柱，机身的每块砖都压在三根上
    // 机身：x=0..11、z=1..2、y=3..5 一块砖高（白色）；两侧 z=0 / z=3 各贴一圈白色裙板
    b.push(brick(0, 3, 1, 6, 2, WHITE), brick(6, 3, 1, 6, 2, WHITE));
    for (const z of [0, 3]) b.push(brick(0, 3, z, 6, 1, WHITE), brick(6, 3, z, 6, 1, WHITE));
    // 蓝色条纹：机身两侧裙板顶上（y=6）各一条，x=0..11
    for (const z of [0, 3]) b.push(plate(0, 6, z, 6, 1, BLUE), plate(6, 6, z, 6, 1, BLUE));
    // 机舱：x=2..8 再叠一层（y=6..8）；x=0..1 的尾梁座也升到同一层，把尾梁和机身接上
    b.push(brick(2, 6, 1, 6, 2, WHITE), brick(8, 6, 1, 1, 2, WHITE), brick(0, 6, 1, 2, 1, WHITE));
    // 座舱窗：x=11 前面两扇（朝 +x），x=9、10 两侧各两扇（朝 ±z），窗户 2 砖高（y=6..11）
    b.push(win(11, 6, 1, 1), win(11, 6, 2, 1));
    for (const x of [9, 10]) b.push(win(x, 6, 1, 2), win(x, 6, 2, 0));
    // 机头：x=12 一块斜面向前下收（蓝色），底下一块 1x2 砖当机头支柱
    b.push(brick(12, 0, 1, 1, 2, DGRAY));
    b.push(slope(12, 3, 1, 1, 2, BLUE, 0));
    // 尾梁：x=-6..-1、z=1、y=6..8（1 格宽、1 砖高），两根尾撑从地面托住
    b.push(brick(-6, 6, 1, 6, 1, WHITE));
    for (const x of [-5, -3, -1]) b.push(brick(x, 0, 1, 1, 1, DGRAY), brick(x, 3, 1, 1, 1, DGRAY));
    // 垂直尾翼：x=-7、y=6..11（蓝色），下面一根柱子落地
    b.push(brick(-7, 0, 1, 1, 1, DGRAY), brick(-7, 3, 1, 1, 1, DGRAY));
    b.push(brick(-7, 6, 1, 1, 1, BLUE), brick(-7, 9, 1, 1, 1, BLUE));
    // 尾桨：x=-8，在尾翼顶上（y=12..13）两块薄板交叉成十字（一块 2x1 横着，一块 1x4 竖着）
    b.push(plate(-8, 12, 1, 2, 1, DGRAY), plate(-8, 13, 0, 1, 2, DGRAY));
    b.push(plate(-8, 14, -1, 1, 2, DGRAY), plate(-8, 14, 1, 1, 2, DGRAY), plate(-8, 15, 2, 1, 2, DGRAY), plate(-8, 15, -2, 1, 2, DGRAY));
    // 桅杆是 2x2 的柱子；主旋翼从桅杆往两边一层层铺出去，每块板都有一半压在下一层的板上：先左右两片桨叶，再前后两片
    for (const x of [5, 6]) for (const z of [1, 2]) b.push(brick(x, 9, z, 1, 1, DGRAY));
    b.push(plate(4, 12, 1, 4, 2, BLACK));
    b.push(plate(2, 13, 1, 4, 2, BLACK), plate(6, 13, 1, 4, 2, BLACK));
    b.push(plate(0, 14, 1, 4, 2, BLACK), plate(8, 14, 1, 4, 2, BLACK), plate(4, 14, 1, 4, 2, BLACK));
    b.push(plate(5, 15, -1, 2, 4, BLACK));
    b.push(plate(5, 16, -3, 2, 4, BLACK), plate(5, 16, 1, 2, 4, BLACK));
    b.push(plate(5, 17, 3, 2, 4, BLACK), plate(5, 17, 1, 2, 2, BLACK));
    b.push(roundPlate(5, 18, 1, DGRAY), roundPlate(6, 18, 1, DGRAY), roundPlate(5, 18, 2, DGRAY), roundPlate(6, 18, 2, DGRAY));   // 桨毂
    return b;
  }

  // ---------- 消防车（车头朝 +x，三轴六轮） ----------
  function firetruck() {
    const b = [];
    const win = (x, y, z, dir) => ({ x, y, z, w: 1, d: 1, h: 6, ci: WHITE, shape: 'window', dir });
    for (const [x, z] of [[1, -1], [1, 4], [5, -1], [5, 4], [9, -1], [9, 4]]) b.push(wheel(x, z));   // 六个立着的车轮
    for (const x of [1, 5, 9]) b.push(brick(x, 0, 0, 2, 4, DGRAY), plate(x, 3, 0, 2, 4, DGRAY), plate(x, 4, 0, 2, 4, DGRAY)); // 车轴
    tile(b, 0, 0, 12, 4, 5, RED, 2, 4);                    // 底盘（架在三根车轴上）
    // 设备箱（车尾 x=0..6）：两层红色 + 灰色顶板
    tile(b, 0, 0, 7, 4, 8, RED, 2, 4);
    tile(b, 0, 0, 7, 4, 11, RED, 2, 4);
    tileP(b, 0, 0, 7, 4, 14, GRAY, 2, 4);
    // 云梯：两条导轨（3x1 薄板，架在设备箱顶和后保险杠上）每升 1 板向后退 2 格，每级中间横一根 1x4 横档，共 6 级
    for (let i = 0; i < 6; i++) {
      const x = 4 - i, y = 15 + i;
      b.push(plate(x, y, 0, 2, 1, DGRAY), plate(x, y, 3, 2, 1, DGRAY));   // 导轨：每升一层向后退一格，一半压在下层的导轨上
      b.push(plate(x + 1, y + 1, 0, 1, 4, WHITE));                        // 横档：两头架在两条导轨上
    }
    b.push(plate(-1, 22, 0, 2, 4, DGRAY));                                 // 云梯顶端的平台
    b.push(round(0, 23, 1, DGRAY), round(0, 23, 2, DGRAY), roundPlate(0, 26, 1, DGRAY), roundPlate(0, 26, 2, DGRAY)); // 水炮
    // 驾驶室（x=7..10）：侧窗、前挡风
    tile(b, 7, 0, 4, 4, 8, RED, 2, 4);
    b.push(brick(7, 11, 0, 1, 4, RED), brick(7, 14, 0, 1, 4, RED));
    for (const z of [0, 3]) { b.push(brick(10, 11, z, 1, 1, RED), brick(10, 14, z, 1, 1, RED), win(8, 11, z, 0), win(9, 11, z, 0)); }
    b.push(brick(8, 11, 1, 2, 2, RED), brick(8, 14, 1, 2, 2, RED));
    b.push(win(10, 11, 1, 1), win(10, 11, 2, 1));
    b.push(brick(7, 17, 0, 4, 4, RED));                    // 驾驶室顶
    for (const x of [7, 9]) b.push(round(x, 20, 1, RED), round(x, 20, 2, BLUE)); // 警灯
    // 引擎盖（斜面）+ 前灯 + 保险杠
    b.push(slope(11, 8, 0, 1, 4, RED, 0));
    b.push(roundPlate(11, 11, 0, YELLOW), roundPlate(11, 11, 3, YELLOW));
    b.push(brick(12, 0, 0, 1, 4, GRAY), plate(12, 3, 0, 1, 4, GRAY), plate(11, 4, 0, 2, 4, GRAY)); // 前保险杠：最上层横跨到车架下面
    b.push(brick(-1, 0, 0, 1, 4, GRAY), plate(-1, 3, 0, 1, 4, GRAY), plate(-1, 4, 0, 2, 4, GRAY)); // 后保险杠：最上层横跨到车架下面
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

  // ---------- 风车（门朝 +z，叶片在正面的十字架） ----------
  function windmill() {
    const b = [];
    // 底层塔身 6x6 三层
    for (const y of [0, 3, 6]) tile(b, 0, 0, 6, 6, y, TAN, 2, 6);
    b.push({ x: 3, y: 0, z: 6, w: 1, d: 1, h: 9, ci: TAN, shape: 'door', dir: 0 });   // 门（贴着正面）
    b.push({ x: 1, y: 0, z: 6, w: 1, d: 1, h: 6, ci: TAN, shape: 'window', dir: 0 }); // 底层的窗
    b.push({ x: 2, y: 0, z: 7, w: 2, d: 2, h: 6, ci: GRAY, shape: 'stairs', dir: 0 }); // 门前台阶
    // 二层 4x4 两层，正面多出一排用来放窗和撑住轴
    for (const y of [9, 12]) tile(b, 1, 1, 4, 4, y, TAN, 2, 4);
    b.push(brick(1, 9, 5, 2, 1, TAN), brick(3, 9, 5, 2, 1, TAN), brick(1, 12, 5, 2, 1, TAN), brick(3, 12, 5, 2, 1, TAN));
    b.push({ x: 0, y: 9, z: 3, w: 1, d: 1, h: 6, ci: TAN, shape: 'window', dir: 3 }); // 二楼的窗（开在侧面，正面那排要留给叶片的轴）
    // 屋顶：外圈斜面 + 屋顶尖
    for (let x = 1; x <= 4; x++) for (let z = 1; z <= 4; z++) {
      if (x > 1 && x < 4 && z > 1 && z < 4) continue;
      const dir = z === 1 ? 3 : z === 4 ? 1 : x === 1 ? 2 : 0;
      b.push(slope(x, 15, z, 1, 1, DRED, dir));
    }
    b.push(brick(2, 15, 2, 2, 2, DRED), brick(2, 18, 2, 2, 2, DRED));
    // 轴：从屋顶前方伸出去
    b.push(brick(2, 15, 5, 2, 2, DGRAY), brick(2, 18, 5, 2, 2, DGRAY));
    // 叶片：竖柱 + 横杆 + 两端加厚，组成十字
    b.push(brick(2, 21, 6, 2, 2, DGRAY), brick(2, 24, 6, 2, 2, DGRAY));
    b.push(plate(1, 27, 6, 4, 2, WHITE), plate(0, 28, 6, 6, 2, WHITE));   // 叶片的横杆：先窄后宽两层薄板，从竖柱上长出来
    b.push(brick(0, 29, 6, 2, 2, WHITE), brick(2, 29, 6, 2, 2, DGRAY), brick(4, 29, 6, 2, 2, WHITE));
    b.push(plate(0, 32, 6, 2, 2, WHITE), brick(2, 32, 6, 2, 2, DGRAY), plate(4, 32, 6, 2, 2, WHITE));
    b.push(plate(2, 35, 6, 2, 2, WHITE));
    return b;
  }


  // ---------- 埃菲尔铁塔（按真塔比例：底座 14 格宽、高约 36 格；四条向内收的腿 + 铁艺格架 + 底层拱门 + 两层平台 + 天线） ----------
  function eiffel() {
    const b = [];
    const IRON = DBROWN, DECK = GRAY;
    const feet = [[0, 0], [8, 0], [0, 8], [8, 8]];
    // 塔基：四条 2x2 的腿（10 格见方），每面三座拱门 —— 中间全是空的，一眼看穿四个塔脚
    for (const [x, z] of feet) b.push(brick(x, 0, z, 2, 2, IRON));
    for (const x of [2, 4, 6]) b.push(arch(x, 0, 0, 2, 1, IRON, 0), arch(x, 0, 9, 2, 1, IRON, 3));
    for (const z of [2, 4, 6]) b.push(arch(0, 0, z, 1, 2, IRON, 1), arch(9, 0, z, 1, 2, IRON, 1));
    for (const y of [3, 6, 9]) for (const [x, z] of feet) b.push(brick(x, y, z, 2, 2, IRON));
    // 第一层平台：铺成一块完整的方台（三层薄板，一层层从四条腿上长出来）
    for (let k = 0; k < 3; k++) slab(b, 12 + k, boxCells(0, 0, 10, 10), DECK, 1);
    // 中段：四条腿往内收一格（8 格见方），中间照样是空的
    for (const y of [15, 18, 21, 24, 27]) for (const [x, z] of [[1, 1], [7, 1], [1, 7], [7, 7]]) b.push(brick(x, y, z, 2, 2, IRON));
    // 第二层平台
    for (let k = 0; k < 3; k++) slab(b, 30 + k, boxCells(0, 0, 10, 10), DECK, 1);
    // 上段：从平台中间长出一截实心的塔头，一路收成 2x2，再插上塔尖和天线
    slab(b, 33, boxCells(2, 2, 6, 6), IRON, 3);
    slab(b, 36, boxCells(3, 3, 4, 4), IRON, 3);
    slab(b, 39, boxCells(4, 4, 2, 2), IRON, 3);
    for (const x of [4, 5]) for (const z of [4, 5]) b.push({ x, y: 42, z, w: 1, d: 1, h: 3, ci: IRON, shape: 'cone' });
    for (const dy of [0, 3, 6, 9, 12]) b.push(round(4, 45 + dy, 4, IRON));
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

  const list = [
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
