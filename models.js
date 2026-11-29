// 模型库：每个模型返回积木列表
//   砖   {x, y, z, w, d, h:3|1, ci}
//   斜面 {x, y, z, w, d, h:3, ci, shape:'slope', dir}  dir: 0=向+x 下斜 1=+z 2=-x 3=-z（w,d 是旋转后的占地）
//   圆件 {x, y, z, w:1, d:1, h:3|1, ci, shape:'round'}
// 颜色索引与 main.js 的 COLORS 一致（0-15 原 16 色，16-23 新增 8 色）
window.LEGO_MODELS = (function () {
  const RED = 0, ORANGE = 1, YELLOW = 2, GREEN = 3, BLUE = 4, LBLUE = 5, PINK = 7, WHITE = 9, BLACK = 10, GRAY = 11, DGRAY = 12, TAN = 13;
  const DBROWN = 16, DGREEN = 18, CREAM = 19, DRED = 20, LGREEN = 21;

  const brick = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 3, ci });
  const plate = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 1, ci });
  const slope = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 3, ci, shape: 'slope', dir });
  const slideP = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 3, ci, shape: 'slide', dir });
  const track = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 1, ci, shape: 'track', dir });
  const arch = (x, y, z, w, d, ci, dir) => ({ x, y, z, w, d, h: 3, ci, shape: 'arch', dir });
  const round = (x, y, z, ci) => ({ x, y, z, w: 1, d: 1, h: 3, ci, shape: 'round' });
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
    tile(b, 1, 1, 8, 4, 0, YELLOW, 2, 4);                    // 脚上一圈收窄
    tile(b, 0, 0, 10, 6, 3, YELLOW, 2, 3);                   // 身体
    tile(b, 0, 0, 10, 6, 6, YELLOW, 2, 3);
    tile(b, 1, 1, 7, 4, 9, YELLOW, 2, 4);                    // 背
    b.push(slope(0, 9, 2, 1, 2, YELLOW, 2));                 // 翘起的尾巴
    b.push(brick(5, 12, 2, 2, 2, YELLOW));                   // 脖子
    b.push(brick(5, 15, 2, 2, 2, YELLOW), brick(7, 15, 2, 2, 2, YELLOW), brick(9, 15, 2, 1, 2, YELLOW)); // 头
    for (const z of [1, 4]) {                                // 头两侧：眼睛是黑砖
      b.push(brick(5, 15, z, 1, 1, YELLOW), brick(6, 15, z, 2, 1, YELLOW), brick(8, 15, z, 1, 1, BLACK), brick(9, 15, z, 1, 1, YELLOW));
    }
    for (let x = 5; x <= 8; x++) b.push(brick(x, 18, 2, 1, 2, YELLOW));   // 头顶
    b.push(slope(9, 18, 2, 1, 2, YELLOW, 0));                // 额头往前收
    for (let x = 5; x <= 9; x++) { b.push(slope(x, 18, 1, 1, 1, YELLOW, 3)); b.push(slope(x, 18, 4, 1, 1, YELLOW, 1)); } // 头顶两侧收圆
    b.push(slope(10, 15, 2, 1, 2, ORANGE, 0));               // 橙色的扁嘴
    b.push(plate(2, 12, 1, 4, 1, WHITE), plate(2, 12, 4, 4, 1, WHITE));   // 翅膀
    b.push(plate(2, 0, -1, 2, 2, ORANGE), plate(2, 0, 5, 2, 2, ORANGE));  // 脚蹼
    return b;
  }

  // ---------- 柴犬（坐姿，朝 +x） ----------
  function dog() {
    const b = [];
    tile(b, 0, 0, 6, 6, 0, ORANGE, 2, 6);                    // 后腿/屁股
    tile(b, 0, 0, 6, 6, 3, ORANGE, 2, 6);
    tile(b, 0, 1, 6, 4, 6, ORANGE, 2, 4);
    for (const y of [9, 12, 15]) {                           // 直立的胸：前面是奶白色
      b.push(brick(3, y, 1, 2, 4, ORANGE), brick(5, y, 1, 2, 4, CREAM), brick(7, y, 1, 2, 4, CREAM));
    }
    for (const z of [1, 4]) {                                // 前腿：白爪子
      b.push(brick(6, 0, z, 2, 1, CREAM), brick(6, 3, z, 2, 1, ORANGE), brick(6, 6, z, 2, 1, ORANGE));
    }
    b.push(brick(4, 18, 2, 4, 2, ORANGE), brick(8, 18, 2, 1, 2, CREAM));  // 头下层
    for (const z of [0, 5]) b.push(brick(4, 18, z, 1, 1, ORANGE), brick(5, 18, z, 2, 1, ORANGE), brick(7, 18, z, 2, 1, CREAM)); // 奶白脸颊
    b.push(brick(4, 21, 2, 4, 2, ORANGE), brick(8, 21, 2, 1, 2, ORANGE));  // 头上层
    for (const z of [0, 5]) b.push(brick(4, 21, z, 1, 1, ORANGE), brick(5, 21, z, 2, 1, ORANGE), brick(7, 21, z, 1, 1, BLACK), brick(8, 21, z, 1, 1, ORANGE)); // 眼睛
    b.push(brick(4, 24, 2, 1, 2, ORANGE));                   // 头顶
    for (let x = 5; x <= 7; x++) b.push(brick(x, 24, 2, 1, 2, ORANGE));
    b.push(slope(8, 24, 2, 1, 2, ORANGE, 0));                // 额头
    for (let x = 5; x <= 7; x++) { b.push(slope(x, 24, 0, 1, 1, ORANGE, 3)); b.push(slope(x, 24, 5, 1, 1, ORANGE, 1)); }
    for (const [z, dir] of [[0, 3], [5, 1]]) {               // 竖起的三角耳朵
      b.push(brick(4, 24, z, 1, 1, ORANGE), slope(4, 27, z, 1, 1, ORANGE, dir));
    }
    b.push(brick(9, 18, 2, 1, 2, CREAM), plate(9, 21, 2, 1, 2, CREAM));   // 吻部
    b.push(round(10, 18, 2, BLACK), round(10, 18, 3, BLACK));             // 黑鼻头
    b.push(brick(-1, 3, 2, 1, 2, ORANGE), brick(-1, 6, 2, 1, 2, ORANGE), slope(-1, 9, 2, 1, 2, ORANGE, 2)); // 尾巴
    return b;
  }

  // ---------- 小别墅（门朝 +z） ----------
  function villa() {
    const b = [];
    const W = 10, D = 8, LAYERS = 4;
    const xs = range(0, W), zs = range(1, D - 1);
    const posts = new Set([0, W - 1]);
    for (let L = 0; L < LAYERS; L++) {
      const y = L * 3, odd = L % 2 === 1;
      const win = L >= 2 ? new Set([2, 3, 6, 7]) : new Set();
      // 前/后墙：两端是深棕墙角柱
      const fb = (z) => (a, len, yy) => b.push(brick(a, yy, z, len, 1, posts.has(a) ? DBROWN : CREAM));
      wall(b, xs, L <= 1 ? new Set([4, 5]) : win, posts, y, fb(D - 1), odd, 4);
      wall(b, xs, win, posts, y, fb(0), odd, 4);
      const sideOpen = L >= 2 ? new Set([2, 3, 4, 5]) : new Set();
      wall(b, zs, sideOpen, new Set(), y, (a, len, yy) => b.push(brick(0, yy, a, 1, len, CREAM)), odd, 4);
      wall(b, zs, sideOpen, new Set(), y, (a, len, yy) => b.push(brick(W - 1, yy, a, 1, len, CREAM)), odd, 4);
    }
    b.push(brick(4, 0, D - 1, 2, 1, DBROWN), brick(4, 3, D - 1, 2, 1, DBROWN));   // 门
    for (const x of [2, 6]) {                                                          // 前后窗
      b.push(brick(x, 6, D - 1, 2, 1, LBLUE), brick(x, 9, D - 1, 2, 1, LBLUE));
      b.push(brick(x, 6, 0, 2, 1, LBLUE), brick(x, 9, 0, 2, 1, LBLUE));
    }
    for (const x of [0, W - 1]) b.push(brick(x, 6, 2, 1, 4, LBLUE), brick(x, 9, 2, 1, 4, LBLUE)); // 侧窗
    b.push(plate(2, 6, D, 2, 1, WHITE), plate(6, 6, D, 2, 1, WHITE));                  // 窗台
    b.push(plate(-1, 6, 2, 1, 4, WHITE), plate(W, 6, 2, 1, 4, WHITE));
    // 人字屋顶：斜面砖一层层往里收；山墙两端用奶白砖填成三角
    const ry = LAYERS * 3;
    const row = (z0, y, dir) => { b.push(slope(0, y, z0, 4, 2, DRED, dir), slope(4, y, z0, 4, 2, DRED, dir), slope(8, y, z0, 2, 2, DRED, dir)); };
    row(-1, ry, 3); row(D - 1, ry, 1);
    row(1, ry + 3, 3); row(5, ry + 3, 1);
    for (let x = 0; x < W; x += 2) { b.push(slope(x, ry + 6, 3, 2, 1, DRED, 3), slope(x, ry + 6, 4, 2, 1, DRED, 1)); } // 屋脊
    const gable = (x) => {
      b.push(brick(x, ry, 1, 1, 6, CREAM));
      b.push(brick(x, ry + 3, 3, 1, 2, CREAM));
    };
    gable(0); gable(W - 1);
    b.push(brick(6, ry + 9, 2, 2, 2, DGRAY), brick(6, ry + 12, 2, 2, 2, DGRAY), plate(6, ry + 15, 2, 2, 2, DGRAY)); // 烟囱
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
    for (const [x, z] of [[2, 0], [2, 3], [9, 0], [9, 3]]) b.push(round(x, 0, z, BLACK)); // 轮子
    tile(b, 0, 0, 12, 4, 3, RED, 2, 4);                                               // 车身
    b.push(brick(0, 6, 0, 2, 4, RED));                                                // 后备箱盖
    b.push(slope(2, 6, 0, 1, 2, LBLUE, 2), slope(2, 6, 2, 1, 2, LBLUE, 2));           // 后挡风玻璃
    b.push(brick(3, 6, 0, 1, 4, LBLUE), brick(4, 6, 0, 2, 4, LBLUE));                 // 车窗
    b.push(slope(6, 6, 0, 1, 2, LBLUE, 0), slope(6, 6, 2, 1, 2, LBLUE, 0));           // 前挡风玻璃
    b.push(brick(7, 6, 0, 2, 4, RED), brick(9, 6, 0, 1, 4, RED));                     // 引擎盖
    b.push(slope(10, 6, 0, 2, 2, RED, 0), slope(10, 6, 2, 2, 2, RED, 0));             // 车头收斜
    b.push(brick(3, 9, 0, 1, 4, RED), brick(4, 9, 0, 2, 4, RED));                     // 车顶
    b.push(roundPlate(9, 9, 0, YELLOW), roundPlate(9, 9, 3, YELLOW));                 // 前灯
    b.push(roundPlate(0, 9, 0, ORANGE), roundPlate(0, 9, 3, ORANGE));                 // 尾灯
    b.push(plate(12, 3, 0, 1, 4, GRAY), plate(-1, 3, 0, 1, 4, GRAY));                  // 保险杠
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
    b.push(round(2, 0, 2, DBROWN), round(2, 3, 2, DBROWN), round(2, 6, 2, DBROWN));  // 树干
    b.push(brick(0, 9, 0, 4, 4, DGREEN), brick(0, 12, 0, 4, 4, GREEN));             // 树冠
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) {                         // 树冠顶收圆
      if (x === 0 || x === 3 || z === 0 || z === 3) {
        const dir = z === 0 ? 3 : z === 3 ? 1 : x === 0 ? 2 : 0;
        b.push(slope(x, 15, z, 1, 1, GREEN, dir));
      }
    }
    b.push(brick(1, 15, 1, 2, 2, GREEN));
    for (const x of [1, 2]) for (const z of [1, 2]) b.push(round(x, 18, z, GREEN));
    b.push(plate(1, 21, 1, 2, 2, DGREEN));
    for (const [x, z] of [[5, 0], [6, 0], [5, 3], [6, 3]]) {                           // 两丛灌木
      b.push(round(x, 0, z, LGREEN), roundPlate(x, 3, z, LGREEN));
    }
    for (const [x, z, ci] of [[-1, -1, RED], [-1, 4, YELLOW], [5, 1, PINK]]) {        // 花
      b.push(round(x, 0, z, GREEN), roundPlate(x, 3, z, ci));
    }
    return b;
  }

  // ---------- 滑梯乐园 ----------
  function playground() {
    const b = [];
    tile(b, 0, 0, 2, 2, 0, BLUE, 2, 2);                    // 塔台
    tile(b, 0, 0, 2, 2, 3, BLUE, 2, 2);
    tile(b, 0, 0, 2, 2, 6, BLUE, 2, 2);
    b.push(plate(0, 9, 0, 2, 2, YELLOW));                  // 平台
    b.push(brick(-1, 0, 0, 1, 1, RED), brick(-1, 3, 0, 1, 1, RED), brick(-1, 6, 0, 1, 1, RED)); // 梯子立柱
    b.push(plate(-2, 1, 0, 1, 1, GRAY), plate(-2, 4, 0, 1, 1, GRAY), plate(-2, 7, 0, 1, 1, GRAY)); // 横档
    b.push(brick(-1, 9, 0, 1, 1, YELLOW), brick(-1, 9, 1, 1, 1, YELLOW)); // 扶手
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
    tileP(b, 1, 2, 10, 3, 0, GRAY, 2, 3);                  // 站台
    tileP(b, 1, 2, 10, 3, 1, GRAY, 2, 3);
    for (const x of [2, 9]) for (let y = 2; y < 8; y += 3) b.push(round(x, y, 2, DGRAY), round(x, y, 4, DGRAY)); // 柱子
    tileP(b, 0, 2, 12, 3, 8, DRED, 2, 3);                  // 顶棚
    b.push(brick(0, 1, 1, 2, 1, RED), brick(2, 1, 1, 2, 1, RED), brick(0, 4, 1, 2, 1, BLUE), round(3, 4, 1, BLACK)); // 火车头
    b.push(brick(5, 1, 1, 2, 1, GREEN), brick(8, 1, 1, 2, 1, YELLOW)); // 车厢
    b.push(brick(2, 1, 5, 2, 1, ORANGE), brick(5, 1, 5, 2, 1, DGRAY), brick(8, 1, 5, 2, 1, ORANGE)); // 货车
    b.push(arch(10, 2, 2, 1, 2, DRED, 1));                 // 站台出口拱门
    b.push(round(11, 0, 0, DGRAY), roundPlate(11, 3, 0, GREEN)); // 信号灯
    return b;
  }

  const list = [
    { id: 'duck', name: '小黄鸭', cat: '动物', build: duck },
    { id: 'dog', name: '柴犬', cat: '动物', build: dog },
    { id: 'tree', name: '大树花园', cat: '自然', build: tree },
    { id: 'car', name: '小轿车', cat: '交通', build: car },
    { id: 'rocket', name: '小火箭', cat: '交通', build: rocket },
    { id: 'villa', name: '小别墅', cat: '建筑', build: villa },
    { id: 'castle', name: '城堡', cat: '建筑', build: castle },
    { id: 'playground', name: '滑梯乐园', cat: '游乐', build: playground },
    { id: 'station', name: '火车站', cat: '交通', build: station },
  ];
  for (const m of list) {
    m.bricks = center(m.build());
    delete m.build;
    m.diff = m.bricks.length <= 35 ? 1 : m.bricks.length <= 70 ? 2 : 3;
  }
  return list;
})();
