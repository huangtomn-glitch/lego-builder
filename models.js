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
    b.push(round(2, 0, 2, DBROWN), round(2, 3, 2, DBROWN), round(2, 6, 2, DBROWN));  // 树干
    b.push(plate(1, 9, 2, 2, 1, DBROWN), plate(1, 10, 1, 2, 2, DBROWN), plate(1, 11, 0, 2, 4, DBROWN), plate(0, 12, 1, 4, 2, DBROWN));   // 树干顶上用薄板一级级加宽（1→2→2x4→十字形），树冠才站得稳
    for (const x of [0, 2]) for (const z of [0, 2]) b.push(brick(x, 13, z, 2, 2, DGREEN));   // 树冠底层：四块 2x2，每块都压在十字形薄板上
    b.push(brick(0, 16, 0, 4, 4, GREEN));             // 树冠
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) {                         // 树冠顶收圆
      if (x === 0 || x === 3 || z === 0 || z === 3) {
        const dir = z === 0 ? 3 : z === 3 ? 1 : x === 0 ? 2 : 0;
        b.push(slope(x, 19, z, 1, 1, GREEN, dir));
      }
    }
    b.push(brick(1, 19, 1, 2, 2, GREEN));
    for (const x of [1, 2]) for (const z of [1, 2]) b.push(round(x, 22, z, GREEN));
    b.push(plate(1, 25, 1, 2, 2, DGREEN));
    for (const [x, z] of [[5, 0], [6, 0], [5, 3], [6, 3]]) {                           // 两丛灌木
      b.push(round(x, 0, z, LGREEN), roundPlate(x, 3, z, LGREEN));
    }
    for (const [x, z, ci] of [[-1, -1, RED], [-1, 4, YELLOW], [5, 1, PINK]]) {        // 花
      b.push(round(x, 0, z, GREEN), roundPlate(x, 3, z, ci));
    }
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
    const N = 6;                                               // 一共 6 层
    for (let i = 0; i < N; i++) {
      const y = i * 3, lo = i, hi = 12 - i;                    // 这一层方台的范围 [lo, hi)
      tile(b, lo, lo, hi - lo, hi - lo, y, TAN, 4, 4);         // 方台本身（大砖）
      if (i === 0) continue;
      for (let k = lo; k < hi; k++) {                          // 下一层露出来的台阶面上铺斜面，四个角用方砖
        const o = i - 1;
        b.push(slope(k, y, o, 1, 1, CREAM, 1), slope(k, y, hi, 1, 1, CREAM, 3));
        if (k > lo && k < hi - 1) b.push(slope(o, y, k, 1, 1, CREAM, 0), slope(hi, y, k, 1, 1, CREAM, 2));
        else b.push(brick(o, y, k, 1, 1, CREAM), brick(hi, y, k, 1, 1, CREAM));
      }
    }
    for (const x of [5, 6]) for (const z of [5, 6]) b.push(brick(x, 18, z, 1, 1, GOLD));   // 塔尖：金色
    for (const x of [5, 6]) for (const z of [5, 6]) b.push({ x, y: 21, z, w: 1, d: 1, h: 3, ci: GOLD, shape: 'cone' });
    return b;
  }

  // ---------- 机器人（面朝 +x：身体 x=1..5、z=1..2，两条手臂 x=0 / x=6，两条腿 x=1..2 / x=4..5 中间留缝） ----------
  // 手臂从 y=8 起才贴到身体侧面，为了不让它悬空，手臂下面各有一根从地面到 y=6 的细柱，手（圆板）收在 y=7
  function robot() {
    const b = [];
    const win = (x, y, z, dir) => ({ x, y, z, w: 1, d: 1, h: 6, ci: WHITE, shape: 'window', dir });
    // 腿：x=1..2 和 x=4..5（各 2 格宽，中间 x=3 留空缝）、z=1..2、y=0..7；深灰
    for (const x of [1, 4]) b.push(brick(x, 0, 1, 2, 2, DGRAY), brick(x, 3, 1, 2, 2, DGRAY), plate(x, 7, 1, 2, 2, DGRAY));
    b.push(plate(0, 6, 1, 3, 2, LBLUE), plate(4, 6, 1, 3, 2, LBLUE));   // 髋部两侧各伸出一块薄板（2 个凸点搭在腿上），手臂站在它上面
    // 脚：1x2 薄板在 y=0 向前（z=0）伸出一格
    b.push(plate(1, 0, 0, 2, 1, BLACK), plate(4, 0, 0, 2, 1, BLACK));
    // 身体：x=1..5、z=1..2、y=8..13 两块砖高，浅蓝。用薄板一层层铺，这样跨过 x=3 空缝的板能架在两条腿上；
    // y=10、11 两层在 (x=3,z=2) 留空，给胸口圆板
    for (const y of [8, 9, 12, 13]) b.push(plate(1, y, 1, 2, 2, LBLUE), plate(3, y, 1, 2, 2, LBLUE), plate(5, y, 1, 1, 2, LBLUE));
    for (const y of [10, 11]) b.push(plate(1, y, 1, 2, 2, LBLUE), plate(4, y, 1, 2, 2, LBLUE), plate(3, y, 1, 1, 1, LBLUE));
    b.push(roundPlate(3, 10, 2, YELLOW), roundPlate(3, 11, 2, YELLOW));             // 胸口：亮黄圆板贴在 z=2 那面
    // 手臂：x=0 和 x=6 各 1 格宽、z=1..2，从髋部的薄板 y=7 一直砌到肩膀 y=15
    for (const x of [0, 6]) {
      b.push(brick(x, 7, 1, 1, 2, LBLUE), brick(x, 10, 1, 1, 2, LBLUE), brick(x, 13, 1, 1, 2, LBLUE));
      b.push(roundPlate(x, 16, 1, YELLOW), roundPlate(x, 16, 2, YELLOW));             // 肩上的黄色圆板
    }
    // 头：x=2..3、z=1..2、y=14..19（两砖高），白色
    b.push(brick(2, 14, 1, 2, 2, WHITE), brick(2, 17, 1, 2, 2, WHITE));
    // 眼睛：两扇窗户（2 砖高，朝 +x）贴在头的前脸外侧 x=4，站在身体顶上（y=14..19）
    b.push(win(4, 14, 1, 1), win(4, 14, 2, 1));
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
    // ---------- 塔身的搭法（规则：每块积木至少一半的凸点压在下面的零件上） ----------
    // 下段和中段：四条 2x2 的粗腿，每一层腿之间铺格架。
    // 腿往里收一格要分两层：第一层每条腿换成 2x3 的砖（往 x 方向伸出一格，4/6 压在旧腿上），
    // 第二层换成另一个方向的 2x3（往 z 方向伸出一格）。第二层同时每隔一格横放一段 2 格的短格架当"垫脚"
    // （一半搭在下一层的格架上），再上面一层的新格架从垫脚上起步（每段 2 格，一半压在垫脚上）。
    const lat = (x, y, z, len, dir, col) => ({ x, y, z, w: dir % 2 === 0 ? len : 1, d: dir % 2 === 0 ? 1 : len, h: 3, ci: col, shape: 'lattice', dir });
    const segs = (a, c) => { const out = []; let x = a; while (x <= c) { const len = Math.min(4, c - x + 1); out.push([x, len]); x += len; } return out; };   // 把 [a, c] 切成最长 4 格的段
    const rails = (y, line, a, c, col) => {                   // 四条边上从 a 到 c 铺格架
      for (const [x, len] of segs(a, c)) {
        b.push(lat(x, y, line, len, 0, col), lat(x, y, W - 1 - line, len, 0, col));
        b.push(lat(line, y, x, len, 1, col), lat(W - 1 - line, y, x, len, 1, col));
      }
    };
    const bridges = (y, line, a, c, col) => {                 // 垫脚：横过来的 2 格短格架
      for (let p = a; p <= c; p += 2) b.push(lat(p, y, line, 2, 1, col), lat(p, y, W - 2 - line, 2, 1, col), lat(line, y, p, 2, 0, col), lat(W - 2 - line, y, p, 2, 0, col));
    };
    const legs22 = (y, o, col) => { for (const [cx, cz] of [[o, o], [W - 2 - o, o], [o, W - 2 - o], [W - 2 - o, W - 2 - o]]) b.push(brick(cx, y, cz, 2, 2, col)); };
    const stepIn = (y, o, col) => {                          // 腿往里收一格（两层）
      for (const cx of [o, W - 3 - o]) for (const cz of [o, W - 2 - o]) b.push(brick(cx, y, cz, 3, 2, col));       // 第一层：往 x 伸
      rails(y, o, o + 3, W - 4 - o, col);
      for (const cx of [o + 1, W - 3 - o]) for (const cz of [o, W - 3 - o]) b.push(brick(cx, y + 3, cz, 2, 3, col)); // 第二层：往 z 伸
      bridges(y + 3, o, o + 3, W - 4 - o, col);
    };
    let y = 0;
    // 第一段（0～57m）
    legs22(y, 0, IRON);
    for (let x = 2; x <= 10; x += 2) b.push(arch(x, y, 0, 2, 1, IRON, 0), arch(x, y, W - 1, 2, 1, IRON, 0), arch(0, y, x, 1, 2, IRON, 1), arch(W - 1, y, x, 1, 2, IRON, 1));   // 底层一圈拱门
    y += 3; legs22(y, 0, IRON); rails(y, 0, 2, 11, IRON);  y += 3;
    stepIn(y, 0, IRON);  y += 6;                            // 0 → 1
    legs22(y, 1, IRON); rails(y, 1, 3, 10, IRON);  y += 3;
    legs22(y, 1, IRON); rails(y, 1, 3, 10, IRON);  y += 3;
    stepIn(y, 1, IRON);  y += 6;                            // 1 → 2
    legs22(y, 2, IRON); rails(y, 2, 4, 9, IRON);  y += 3;
    legs22(y, 2, IRON); rails(y, 2, 4, 9, IRON);  y += 3;
    stepIn(y, 2, IRON);  y += 6;                            // 2 → 3
    legs22(y, 3, IRON); rails(y, 3, 5, 8, IRON);  y += 3;
    legs22(y, 3, IRON); rails(y, 3, 5, 8, IRON);  y += 3;
    for (const [px, pz] of [[3, 3], [5, 3], [7, 3], [9, 3], [3, 10], [5, 10], [7, 10], [9, 10], [3, 5], [3, 7], [9, 5], [9, 7]]) b.push(plate(px, y, pz, 2, 2, GRAY));   // 第一层平台（57m）：一圈 2x2 的板
    y += 1;
    // 第二段（57～115m）
    legs22(y, 3, BROWN); rails(y, 3, 5, 8, BROWN);  y += 3;
    legs22(y, 3, BROWN); rails(y, 3, 5, 8, BROWN);  y += 3;
    stepIn(y, 3, BROWN);  y += 6;                            // 3 → 4
    legs22(y, 4, BROWN); rails(y, 4, 6, 7, BROWN);  y += 3;
    for (const [px, pz] of [[4, 4], [6, 4], [8, 4], [4, 6], [8, 6], [4, 8], [6, 8], [8, 8]]) b.push(plate(px, y, pz, 2, 2, GRAY));   // 第二层平台（115m）
    y += 1;
    // 第三段（115～276m）：四根 1x1 的细腿 + 每一层一圈格架，又高又直
    for (let k = 0; k < 16; k++) {
      y += k ? 3 : 0;
      for (const [cx, cz] of [[5, 5], [8, 5], [5, 8], [8, 8]]) b.push(brick(cx, y, cz, 1, 1, GRAY));
      rails(y, 5, 6, 7, GRAY);
    }
    y += 3;
    for (const [px, pz] of [[5, 5], [7, 5], [5, 7], [7, 7]]) b.push(plate(px, y, pz, 2, 2, GRAY));   // 顶层平台（276m）
    y += 1;
    b.push(brick(6, y, 6, 2, 2, GRAY), brick(6, y + 3, 6, 2, 2, GRAY), plate(6, y + 6, 6, 2, 2, GRAY));  y += 7;   // 顶上的小塔
    for (const x of [6, 7]) for (const z of [6, 7]) b.push(round(x, y, z, GRAY));
    for (const x of [6, 7]) for (const z of [6, 7]) b.push({ x, y: y + 3, z, w: 1, d: 1, h: 3, ci: GRAY, shape: 'cone' });
    y += 6;
    for (const dy of [0, 3, 6, 9]) b.push(round(6, y + dy, 6, GRAY));   // 天线
    return b;
  }

  // ---------- 东方明珠（宽底座斜撑三脚架 + 巨型下球 + 三柱 + 中型上球 + 太空舱 + 塔尖） ----------
  function pearl() {
    const b = [];
    const octPlate = (y, ci) => {
      b.push(plate(2, y, 3, 2, 3, ci), plate(4, y, 3, 3, 3, ci));
      b.push(plate(3, y, 2, 3, 1, ci), plate(3, y, 6, 3, 1, ci));
    };
    const octBrick = (y, ci) => {
      b.push(brick(2, y, 3, 2, 3, ci), brick(4, y, 3, 3, 3, ci));
      b.push(brick(3, y, 2, 3, 1, ci), brick(3, y, 6, 3, 1, ci));
    };
    // 1. 9x9 八角形广场底座（中心在 x=4, z=4，全部使用 SIZES 合法规格）
    tileP(b, 0, 2, 9, 5, 0, DGRAY, 3, 3);
    b.push(plate(1, 0, 1, 3, 1, DGRAY), plate(4, 0, 1, 4, 1, DGRAY));
    b.push(plate(1, 0, 7, 3, 1, DGRAY), plate(4, 0, 7, 4, 1, DGRAY));
    b.push(plate(2, 0, 0, 3, 1, DGRAY), plate(5, 0, 0, 2, 1, DGRAY));
    b.push(plate(2, 0, 8, 3, 1, DGRAY), plate(5, 0, 8, 2, 1, DGRAY));
    // 2. 三条斜向内的三脚架巨柱（120° 分布，每步向中心收 1 格，保证 >=50% 支撑）
    // 左后斜柱
    b.push(brick(1, 1, 2, 2, 1, GRAY), brick(1, 4, 2, 2, 1, GRAY), brick(2, 7, 2, 1, 2, GRAY), brick(2, 10, 3, 2, 1, GRAY), brick(3, 13, 3, 1, 2, GRAY));
    // 右后斜柱（沿 x=4 镜像）
    b.push(brick(6, 1, 2, 2, 1, GRAY), brick(6, 4, 2, 2, 1, GRAY), brick(6, 7, 2, 1, 2, GRAY), brick(5, 10, 3, 2, 1, GRAY), brick(5, 13, 3, 1, 2, GRAY));
    // 前斜柱（沿 z 轴向中心斜撑）
    b.push(brick(4, 1, 6, 1, 2, GRAY), brick(4, 4, 5, 1, 2, GRAY), brick(4, 7, 5, 1, 2, GRAY), brick(4, 10, 4, 1, 2, GRAY), brick(4, 13, 4, 1, 2, GRAY));
    // 3. 承托大球的托架（y=16..19）：先由 3 根柱顶连成中心 3x3 托盘，再外扩成十字托住 5x5 八角形下球
    b.push(plate(3, 16, 3, 3, 2, GRAY), plate(4, 16, 5, 1, 1, GRAY));
    b.push(plate(3, 17, 3, 3, 1, GRAY), plate(3, 17, 4, 3, 2, GRAY));
    b.push(plate(3, 18, 3, 3, 3, GRAY));
    // y=19（粉色下球底圈：覆盖 x=3..5, z=2..6 与 x=2..6, z=4，每块至少 50% 压在 3x3 托盘上）
    b.push(plate(3, 19, 2, 1, 2, PINK), plate(4, 19, 2, 1, 2, PINK), plate(5, 19, 2, 1, 2, PINK));
    b.push(plate(3, 19, 5, 1, 2, PINK), plate(4, 19, 5, 1, 2, PINK), plate(5, 19, 5, 1, 2, PINK));
    b.push(plate(2, 19, 4, 2, 1, PINK), plate(5, 19, 4, 2, 1, PINK), plate(4, 19, 4, 1, 1, PINK));
    // 4. 标志性巨大下球（5x5 八角球体，y=20..30，中间带白色观光环）
    b.push(brick(2, 20, 3, 2, 3, PINK), brick(5, 20, 3, 2, 3, PINK));
    b.push(brick(4, 20, 2, 1, 2, PINK), brick(4, 20, 5, 1, 2, PINK), brick(4, 20, 4, 1, 1, PINK));
    b.push(brick(3, 20, 2, 1, 1, PINK), brick(5, 20, 2, 1, 1, PINK), brick(3, 20, 6, 1, 1, PINK), brick(5, 20, 6, 1, 1, PINK));
    octPlate(23, WHITE);                                           // 白色灯带
    octBrick(24, PINK);
    // 下球顶部向内收圆（外圈斜面向外斜，中心 3x3 实心）
    b.push(brick(3, 27, 3, 3, 3, PINK));
    for (const z of [3, 4, 5]) { b.push(slope(2, 27, z, 1, 1, PINK, 2), slope(6, 27, z, 1, 1, PINK, 0)); }
    for (const x of [3, 4, 5]) { b.push(slope(x, 27, 2, 1, 1, PINK, 3), slope(x, 27, 6, 1, 1, PINK, 1)); }
    b.push(plate(3, 30, 3, 3, 3, PINK));
    // 5. 中段三根细立柱（y=31..39，三柱合一）
    for (const [cx, cz] of [[3, 3], [5, 3], [4, 5]]) for (const y of [31, 34, 37, 40, 43, 46, 49, 52, 55, 58]) b.push(round(cx, y, cz, GRAY));   // 这一段拉长，塔才显得细高
    // 6. 中型上球（3x3，明显小于下球，y=40..49）
    b.push(plate(3, 61, 3, 3, 1, GRAY), plate(4, 61, 4, 1, 2, GRAY)); // 先把 3 根细柱桥接起来
    b.push(plate(3, 62, 3, 3, 3, GRAY));
    b.push(brick(3, 63, 3, 3, 3, PINK));
    b.push(plate(3, 66, 3, 3, 3, WHITE));                            // 上球白色观光带
    b.push(brick(4, 67, 4, 1, 1, PINK));
    for (let x = 3; x <= 5; x++) for (let z = 3; z <= 5; z++) {
      if (x === 4 && z === 4) continue;
      const dir = z === 3 ? 3 : z === 5 ? 1 : x === 3 ? 2 : 0;
      b.push(slope(x, 67, z, 1, 1, PINK, dir));
    }
    // 7. 太空舱小球 + 细长红白塔尖（y=49..59）
    b.push(round(4, 70, 4, GRAY));
    b.push(round(4, 73, 4, PINK));                                    // 迷你太空舱
    b.push(round(4, 76, 4, WHITE), round(4, 79, 4, WHITE), roundPlate(4, 82, 4, RED), roundPlate(4, 83, 4, RED)); // 细长的天线
    return b;
  }

  // ---------- 悉尼歌剧院（弧形斜面拼的贝壳屋顶，两到四级高） ----------
  function opera() {
    const b = [];
    const curved = (x, y, z, w, d, dir) => ({ x, y, z, w, d, h: 3, ci: WHITE, shape: 'curved', dir });
    const shell = (x0, len, levels) => {                      // 一片贝壳：沿 x 方向 len 长，横截面是背靠背的两道弧
      for (let x = x0; x < x0 + len; x += 2) {
        b.push(curved(x, 0, -2, 2, 2, 3), curved(x, 0, 2, 2, 2, 1));
        b.push(curved(x, 3, -1, 2, 2, 3), curved(x, 3, 1, 2, 2, 1));
        if (levels >= 3) b.push(curved(x, 6, 0, 2, 1, 3), curved(x, 6, 1, 2, 1, 1));
        if (levels >= 4) b.push(curved(x, 9, 0, 2, 1, 3), curved(x, 9, 1, 2, 1, 1));
      }
    };
    shell(0, 4, 2); shell(5, 4, 4); shell(10, 4, 3);
    tileP(b, -1, -4, 16, 2, 0, TAN, 4, 2);                   // 前后的平台
    tileP(b, -1, 4, 16, 2, 0, TAN, 4, 2);
    b.push(plate(-1, 0, -2, 1, 6, TAN), plate(14, 0, -2, 1, 6, TAN)); // 两头的平台
    return b;
  }

  // ---------- 大本钟（底座 + 带窗户的方塔 + 钟面 + 圆锥尖顶） ----------
  function bigben() {
    const b = [];
    for (const y of [0, 3, 6]) b.push(brick(0, y, 0, 2, 6, TAN), brick(2, y, 0, 2, 6, TAN), brick(4, y, 0, 2, 6, TAN)); // 底座
    const solid = (y) => { b.push(brick(1, y, 1, 2, 4, TAN), brick(3, y, 1, 2, 4, TAN)); };
    const win = (x, y, z, dir) => ({ x, y, z, w: 1, d: 1, h: 6, ci: WHITE, shape: 'window', dir });
    // 带窗的一层（两层砖高）：每面中间一格是窗户，旁边一格、四个角和中间都是实心砖（窗户顶上没有凸点，不能承重）
    const winLayer = (y) => {
      b.push(win(2, y, 4, 0), win(2, y, 1, 2), win(4, y, 2, 1), win(1, y, 2, 3));
      for (const [cx, cz] of [[1, 1], [4, 1], [1, 4], [4, 4], [3, 1], [3, 4], [1, 3], [4, 3]]) b.push(brick(cx, y, cz, 1, 1, TAN), brick(cx, y + 3, cz, 1, 1, TAN));
      b.push(brick(2, y, 2, 2, 2, TAN), brick(2, y + 3, 2, 2, 2, TAN));
    };
    // 窗户上面那一层：每块 1x2 的砖一半压在旁边的实心砖上、一半盖在窗户顶上（真实乐高的砌法）
    const bridge = (y) => {
      b.push(brick(2, y, 4, 2, 1, TAN), brick(2, y, 1, 2, 1, TAN), brick(4, y, 2, 1, 2, TAN), brick(1, y, 2, 1, 2, TAN));
      for (const [cx, cz] of [[1, 1], [4, 1], [1, 4], [4, 4]]) b.push(brick(cx, y, cz, 1, 1, TAN));
      b.push(brick(2, y, 2, 2, 2, TAN));
    };
    solid(9); winLayer(12); bridge(18); solid(21); winLayer(24); bridge(30); solid(33);
    b.push(plate(1, 36, 1, 4, 4, WHITE), brick(1, 37, 1, 4, 4, WHITE));   // 钟面那一层
    for (const x of [2, 3]) b.push(roundPlate(x, 40, 1, BLACK), roundPlate(x, 40, 4, BLACK));
    for (const z of [2, 3]) b.push(roundPlate(1, 40, z, BLACK), roundPlate(4, 40, z, BLACK));
    for (const [cx, cz] of [[1, 1], [4, 1], [1, 4], [4, 4], [2, 2], [3, 2], [2, 3], [3, 3]]) b.push(roundPlate(cx, 40, cz, WHITE)); // 其余格子用白色圆板垫平
    // 尖顶：外圈 12 个圆锥立在圆板上；中间 2x2 是一块实心砖，上面的塔尖从这块砖往上砌（不靠圆锥尖顶着）
    for (let x = 1; x <= 4; x++) for (let z = 1; z <= 4; z++) if (x === 1 || x === 4 || z === 1 || z === 4) b.push({ x, y: 41, z, w: 1, d: 1, h: 3, ci: DGREEN, shape: 'cone' });
    b.push(brick(2, 41, 2, 2, 2, DGREEN));
    for (const y of [44, 47]) for (const x of [2, 3]) for (const z of [2, 3]) b.push(round(x, y, z, DGREEN));
    for (const x of [2, 3]) for (const z of [2, 3]) b.push({ x, y: 50, z, w: 1, d: 1, h: 3, ci: DGREEN, shape: 'cone' });   // 塔尖：圆锥插在圆砖的凸点上，上面不再放东西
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
