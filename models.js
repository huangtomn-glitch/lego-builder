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
    tile(b, 1, 1, 8, 4, 0, YELLOW, 2, 4);                    // 脚上一层收窄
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
    for (const cx of [2, 5, 7]) for (const y of [0, 3, 6, 9]) b.push(brick(cx, y, 3, 1, 1, CREAM)); // 屋里的柱子，撑住阁楼楼板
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
    for (const x of [1, 3, 5, 7, 9, 11]) for (const z of [2, 4]) b.push(round(x, 2, z, DGRAY), round(x, 5, z, DGRAY)); // 柱子：每块顶棚板都有柱子
    tileP(b, 0, 2, 12, 3, 8, DRED, 2, 3);                   // 顶棚
    b.push(brick(0, 1, 1, 2, 1, RED), brick(2, 1, 1, 2, 1, RED), brick(0, 4, 1, 2, 1, BLUE), round(3, 4, 1, BLACK)); // 火车头
    b.push(brick(5, 1, 1, 2, 1, GREEN), brick(8, 1, 1, 2, 1, YELLOW)); // 车厢
    b.push(brick(2, 1, 5, 2, 1, ORANGE), brick(5, 1, 5, 2, 1, DGRAY), brick(8, 1, 5, 2, 1, ORANGE)); // 货车
    b.push(arch(10, 2, 3, 1, 2, DRED, 1));                  // 站台出口拱门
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
    for (const y of [7, 10, 13, 16, 19]) b.push(round(6, y, 1, WHITE));       // 桅杆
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

  // ---------- 霸王龙（头朝 +x） ----------
  function trex() {
    const b = [];
    // 两条 3 块高的腿，脚掌往前伸
    for (const x of [1, 5]) { b.push(brick(x, 0, 1, 2, 2, LGREEN), brick(x, 3, 1, 2, 2, LGREEN), brick(x, 6, 1, 2, 2, LGREEN)); }
    b.push(plate(3, 0, 1, 1, 2, LGREEN), plate(7, 0, 1, 1, 2, LGREEN));
    // 尾巴从地面立起来，越往尖上越窄越矮
    b.push(brick(-5, 0, 1, 1, 1, LGREEN), slope(-5, 3, 1, 1, 1, LGREEN, 2));
    b.push(brick(-4, 0, 1, 2, 1, LGREEN), brick(-4, 3, 1, 2, 1, LGREEN), brick(-4, 6, 1, 2, 1, LGREEN));
    b.push(brick(-2, 0, 1, 2, 2, LGREEN), brick(-2, 3, 1, 2, 2, LGREEN), brick(-2, 6, 1, 2, 2, LGREEN), brick(-2, 9, 1, 2, 2, LGREEN));
    tile(b, 0, 1, 8, 4, 9, LGREEN, 2, 4);                      // 身体（架在腿上）
    tile(b, 0, 1, 8, 4, 12, LGREEN, 2, 4);
    for (const x of [0, 2]) b.push(slope(x, 15, 2, 1, 1, LGREEN, 2));   // 背上的骨板
    b.push(brick(4, 15, 1, 2, 2, LGREEN));                      // 脖子：只有 2x2，让头看起来是单独的
    b.push(brick(3, 18, 0, 2, 2, LGREEN), brick(5, 18, 0, 1, 2, WHITE), brick(3, 18, 2, 2, 2, LGREEN), brick(5, 18, 2, 1, 2, WHITE)); // 头下层，前排是白牙齿
    b.push(brick(3, 21, 0, 2, 1, LGREEN), brick(5, 21, 0, 1, 1, BLACK), brick(3, 21, 3, 2, 1, LGREEN), brick(5, 21, 3, 1, 1, BLACK)); // 眼睛
    b.push(brick(3, 21, 1, 2, 2, LGREEN));                      // 头上层
    b.push(slope(5, 21, 1, 1, 1, LGREEN, 0), slope(5, 21, 2, 1, 1, LGREEN, 0));    // 吻部往前收
    return b;
  }

  // ---------- 旋转木马 ----------
  function carousel() {
    const b = [];
    b.push(plate(0, 0, 0, 4, 4, RED));                         // 底盘
    const seats = [[0, 0, YELLOW, RED], [3, 0, PINK, WHITE], [0, 3, LBLUE, WHITE], [3, 3, LGREEN, WHITE]];
    for (const [x, z, c1, c2] of seats) b.push(round(x, 1, z, c1), roundPlate(x, 4, z, c2)); // 四个座位
    for (const y of [1, 4, 7, 10]) for (const x of [1, 2]) for (const z of [1, 2]) b.push(round(x, y, z, GRAY)); // 2x2 的柱子
    b.push(brick(0, 13, 0, 4, 4, BLUE));                       // 顶棚底
    for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) {  // 锥形顶：外圈斜面
      if (x === 0 || x === 3 || z === 0 || z === 3) {
        const dir = z === 0 ? 3 : z === 3 ? 1 : x === 0 ? 2 : 0;
        b.push(slope(x, 16, z, 1, 1, BLUE, dir));
      }
    }
    b.push(brick(1, 16, 1, 2, 2, BLUE));
    for (const x of [1, 2]) for (const z of [1, 2]) b.push(roundPlate(x, 19, z, WHITE));
    b.push(round(1, 20, 1, RED), roundPlate(1, 23, 1, YELLOW));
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
    for (const z of [0, 3]) b.push(plate(1, 0, z, 6, 1, DGRAY), plate(7, 0, z, 3, 1, DGRAY));
    for (const x of [2, 7]) for (const z of [0, 2]) b.push(plate(x, 1, z, 1, 2, DGRAY), plate(x, 2, z, 1, 2, DGRAY));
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
    for (const x of [-5, -2]) b.push(brick(x, 0, 1, 1, 1, DGRAY), brick(x, 3, 1, 1, 1, DGRAY));
    // 垂直尾翼：x=-7、y=6..11（蓝色），下面一根柱子落地
    b.push(brick(-7, 0, 1, 1, 1, DGRAY), brick(-7, 3, 1, 1, 1, DGRAY));
    b.push(brick(-7, 6, 1, 1, 1, BLUE), brick(-7, 9, 1, 1, 1, BLUE));
    // 尾桨：x=-8，在尾翼顶上（y=12..13）两块薄板交叉成十字（一块 2x1 横着，一块 1x4 竖着）
    b.push(plate(-8, 12, 1, 2, 1, DGRAY));
    b.push(plate(-8, 13, -1, 1, 4, DGRAY));
    // 桅杆：1x1 砖在 (6,9)；主旋翼：13 格薄板沿 x（x=0..12, z=1）+ 9 格薄板沿 z（x=6, z=-3..5），十字交叉。
    // 支撑规则只允许"底下有东西"的零件，所以旋翼分 3 层从桅杆往两侧搭：y=12 左半、y=13 右半 + 横向、y=14 两端
    b.push(brick(6, 9, 1, 1, 1, DGRAY));
    b.push(plate(1, 12, 1, 6, 1, BLACK));                                    // x=1..6
    b.push(plate(0, 13, 1, 2, 1, BLACK));                                    // x=0..1
    b.push(plate(6, 13, -3, 1, 6, BLACK));                                   // z=-3..2
    b.push(plate(6, 14, 1, 6, 1, BLACK));                                    // x=6..11
    b.push(plate(6, 14, 2, 1, 4, BLACK));                                    // z=2..5
    b.push(plate(11, 15, 1, 2, 1, BLACK));                                   // x=11..12
    b.push(roundPlate(6, 15, 1, DGRAY));                                     // 桨毂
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
      const x = 4 - i * 2, y = 15 + i;
      b.push(plate(x, y, 0, 3, 1, DGRAY), plate(x, y, 3, 3, 1, DGRAY));
      b.push(plate(x + 1, y + 1, 0, 1, 4, WHITE));
    }
    b.push(round(-5, 22, 1, DGRAY), round(-5, 22, 2, DGRAY), roundPlate(-5, 25, 1, DGRAY), roundPlate(-5, 25, 2, DGRAY)); // 云梯顶端的水炮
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

  // ---------- 摩天轮（从 +z 看是一条细竖直圆环：轮子只在 z=0 这一层，圆心 (0,12)、半径 6；两侧阶梯支架在 z=-1 / z=1） ----------
  // 轮圈、辐条、吊舱都是真正的悬臂，靠两侧支架夹住轮轴固定；list 里用 allowCantilever: true 跳过"脚下必须有东西"
  function ferriswheel() {
    const b = [];
    const CY = 12, Z = 0;                                      // 轮心 (0,12)，轮面 z=0
    const rp = (x, y, ci) => b.push(roundPlate(x, y, Z, ci));   // 1x1 圆板
    const pl = (x, y, ci) => b.push(plate(x, y, Z, 1, 1, ci));  // 1x1 薄板
    // 圆环：每 12° 取一点 (round(6cosθ), 12+round(6sinθ))；相邻两点之间补上 4 邻接的过渡格（每步只动 x 或 y 一格），
    // 否则 12° 采样在对角方向会"跳格"（例如 (5,16)→(3,17)），整圈连不成一体。只在第一象限补，再按 (0,12) 镜像到四象限，
    // 得到一圈 4 连通、完全对称的细环（48 格），全部 1x1 圆板
    const ring = new Set();
    const q1 = [];
    for (let d = 0; d <= 90; d += 12) {
      const t = d * Math.PI / 180;
      q1.push([Math.round(6 * Math.cos(t)), CY + Math.round(6 * Math.sin(t))]);
    }
    q1.push([0, CY + 6]);                                     // 12 的倍数里没有 90°，顶点 (0,18) 要单独加上
    const mirror = (x, y) => { const dy = y - CY; for (const [mx, my] of [[x, y], [-x, y], [x, CY - dy], [-x, CY - dy]]) ring.add(mx + ',' + my); };
    for (let i = 0; i < q1.length - 1; i++) {
      const a = q1[i], c = q1[i + 1];
      mirror(a[0], a[1]);
      let [x, y] = a;
      while (x !== c[0] || y !== c[1]) {
        if (x !== c[0] && Math.abs(c[0] - x) >= Math.abs(c[1] - y)) x += Math.sign(c[0] - x); else y += Math.sign(c[1] - y);
        mirror(x, y);
      }
    }
    mirror(q1[q1.length - 1][0], q1[q1.length - 1][1]);    // 顶点 (0,18)（以及镜像的底点 (0,6)）
    for (const k of ring) { const [x, y] = k.split(',').map(Number); rp(x, y, RED); }
    rp(0, CY, WHITE);                                           // 轮毂
    // 辐条：横 (x,12) x=±1..5；竖 (0,y) y=7..11 和 13..17。顶部吊舱占 y=15..17，所以竖辐条上半段只铺到 14
    for (const x of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]) pl(x, CY, WHITE);
    for (const y of [7, 8, 9, 10, 11, 13, 14]) pl(0, y, WHITE);
    // 吊舱 4 个（1 宽 1 深 3 板高的砖块）：左右挂在 x=±6 环格下方（环在 x=±6 占 y=11..13，所以吊舱是 y=8..10），
    // 顶部 (0,15..17) 接在竖辐条上端，底部 (0,3..5) 挂在环底格 (0,6) 下面
    b.push(brick(6, 8, Z, 1, 1, YELLOW), brick(-6, 8, Z, 1, 1, GREEN));
    b.push(brick(0, 15, Z, 1, 1, PINK), brick(0, 3, Z, 1, 1, BLUE));
    // 两侧阶梯支架（z=-1 和 z=1）：两条 1 格宽的斜柱从 (±7,0) 每步 x 收 1、y 升 1 砌到 (0,7) 汇合，
    // 再从 (0,7) 直上到轮轴 (0,12)；每块 1x1 砖高 3，和前一块重叠 2 层，所以整条斜柱是贴在一起的
    for (const z of [-1, 1]) {
      for (let i = 0; i <= 7; i++) b.push(brick(7 - i, i, z, 1, 1, DGRAY));          // 右斜柱 (7,0)→(0,7)
      for (let i = 0; i <= 6; i++) b.push(brick(-7 + i, i, z, 1, 1, DGRAY));         // 左斜柱 (-7,0)→(-1,6)
      b.push(plate(0, 10, z, 1, 1, DGRAY), plate(0, 11, z, 1, 1, DGRAY));            // 顶柱 (0,10..11)
      b.push(round(0, CY, z, DGRAY));                           // 轮轴两端：圆砖 (0,12..14) 夹住 z=0 的轮毂
    }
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
    b.push(brick(1, 9, 5, 1, 1, TAN), brick(3, 9, 5, 2, 1, TAN), brick(1, 12, 5, 1, 1, TAN), brick(3, 12, 5, 2, 1, TAN));
    b.push({ x: 2, y: 9, z: 5, w: 1, d: 1, h: 6, ci: TAN, shape: 'window', dir: 0 }); // 二楼的窗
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
    b.push(plate(0, 27, 6, 6, 2, WHITE));
    b.push(brick(0, 28, 6, 2, 2, WHITE), brick(2, 28, 6, 2, 2, DGRAY), brick(4, 28, 6, 2, 2, WHITE));
    b.push(plate(0, 31, 6, 2, 2, WHITE), brick(2, 31, 6, 2, 2, DGRAY), plate(4, 31, 6, 2, 2, WHITE));
    b.push(plate(2, 34, 6, 2, 2, WHITE));
    return b;
  }


  // ---------- 埃菲尔铁塔（按真塔比例：底座 14 格宽、高约 36 格；四条向内收的腿 + 铁艺格架 + 底层拱门 + 两层平台 + 天线） ----------
  function eiffel() {
    const b = [];
    const W = 14, IRON = DBROWN;                              // 真塔是"埃菲尔铁塔棕"
    const lat = (x, y, z, len, dir) => ({ x, y, z, w: dir % 2 === 0 ? len : 1, d: dir % 2 === 0 ? 1 : len, h: 3, ci: IRON, shape: 'lattice', dir });
    // 一段塔身：offsets 是每一层腿离外角的格数；腿往里挪的那一层用 2x2 的砖跨在新旧位置上；thick 里的层用 2x2 粗腿
    const legs = (offsets, y0, railAt, thick, col) => {
      let bridges = null;                                      // 上一层（腿往里挪的那层）在四角留下的"垫脚"格子的 x 位置
      offsets.forEach((o, k) => {
        const y = y0 + k * 3, prev = k > 0 ? offsets[k - 1] : o, step = o !== prev, m = Math.min(o, prev);
        const big = step || thick.includes(k), sz = big ? 2 : 1;
        const lo = big ? m : o, hi = big ? W - 2 - m : W - 1 - o;
        for (const [cx, cz] of [[lo, lo], [hi, lo], [lo, hi], [hi, hi]]) b.push(brick(cx, y, cz, sz, sz, col));
        if (!railAt.includes(k) || (step && m + 2 > W - 3 - m)) { bridges = null; return; }   // 腿已经挨到一起，中间放不下格架
        const line = big ? m : o;                              // 格架铺在哪一条线上
        if (step) {
          // 腿往里挪的这一层：原来的线上继续铺格架（压在下层格架上），再每隔三格横着放一段 2 格的短格架，
          // 一头搭在原线上、另一头伸到里面那条线上，给上一层的格架当垫脚 —— 这样没有一块是悬空的
          const P = [m + 2]; for (let p = m + 5; p < W - 3 - m; p += 3) P.push(p); P.push(W - 3 - m);
          for (const p of P) b.push(lat(p, y, m, 2, 1), lat(p, y, W - 2 - m, 2, 1), lat(m, y, p, 2, 0), lat(W - 2 - m, y, p, 2, 0));
          for (let i = 0; i + 1 < P.length; i++) {
            const a = P[i] + 1, c = P[i + 1] - 1; if (c <= a) continue;
            for (const zz of [m, W - 1 - m]) b.push(lat(a, y, zz, c - a + 1, 0));
            for (const xx of [m, W - 1 - m]) b.push(lat(xx, y, a, c - a + 1, 1));
          }
          bridges = P;
        } else if (bridges) {
          // 紧挨着的那一层：每段格架都从一个垫脚上起步
          const P = bridges;
          for (let i = 0; i + 1 < P.length; i++) {
            const a = P[i], c = i + 2 < P.length ? P[i + 1] - 1 : P[P.length - 1];
            for (const zz of [line, W - 1 - line]) b.push(lat(a, y, zz, c - a + 1, 0));
            for (const xx of [line, W - 1 - line]) b.push(lat(xx, y, a, c - a + 1, 1));
          }
          bridges = null;
        } else {
          const inner = line + 1, outer = W - 2 - line;
          const fill = (place) => { let x = inner; while (x <= outer) { const len = Math.min(4, outer - x + 1); if (len === 3) { place(x, 2); place(x + 2, 1); x += 3; } else { place(x, len); x += len; } } };
          for (const zz of [line, W - 1 - line]) fill((x, len) => b.push(lat(x, y, zz, len, 0)));
          for (const xx of [line, W - 1 - line]) fill((x, len) => b.push(lat(xx, y, x, len, 1)));
        }
      });
      return y0 + offsets.length * 3;
    };
    let y = 0;
    // 第一段（0～57m）：底部两层是粗腿 + 一圈拱门，往上腿一格一格往里收，腿之间是格架
    y = legs([0, 0, 1, 1, 2, 2, 3], y, [2, 3, 4, 5, 6], [0, 1], IRON);   // 拱门上面每一层都有格架，层层叠在下面的零件上；真塔下面深、上面浅
    for (const yy of [0, 3]) for (let x = 2; x <= 10; x += 2) {
      b.push(arch(x, yy, 0, 2, 1, IRON, 0), arch(x, yy, W - 1, 2, 1, IRON, 0), arch(0, yy, x, 1, 2, IRON, 1), arch(W - 1, yy, x, 1, 2, IRON, 1));
    }
    for (const [px, pz, pw, pd] of [[2, 2, 4, 4], [6, 2, 4, 4], [10, 2, 2, 4], [2, 6, 4, 4], [10, 6, 2, 4], [2, 10, 4, 2], [6, 10, 4, 2], [10, 10, 2, 2]]) b.push(plate(px, y, pz, pw, pd, GRAY));
    y += 1;                                                    // 第一层平台（57m）：一圈 4 格宽的环，中间留空（下面没有东西就不能铺板）
    // 第二段（57～115m）
    y = legs([3, 3, 4, 4, 5, 5], y, [0, 1, 2, 3, 4], [], BROWN);
    b.push(plate(4, y, 4, 4, 4, GRAY), plate(8, y, 4, 2, 4, GRAY), plate(4, y, 8, 4, 2, GRAY), plate(8, y, 8, 2, 2, GRAY));  y += 1;   // 第二层平台（115m），凸出腿外一圈
    // 第三段（115～276m）：又高又直的一段，中途往里收一格
    const up = []; for (let k = 0; k < 18; k++) up.push(k < 11 ? 5 : 6);
    y = legs(up, y, [...Array(11).keys()], [], GRAY);   // 这一段每一层都是格架（真塔上半段就是整片的铁艺）
    b.push(plate(6, y, 6, 2, 2, GRAY));  y += 1;           // 顶层平台（276m）
    b.push(brick(6, y, 6, 2, 2, GRAY), brick(6, y + 3, 6, 2, 2, GRAY), plate(6, y + 6, 6, 2, 2, GRAY));  y += 7;   // 顶上的小塔
    for (const x of [6, 7]) for (const z of [6, 7]) b.push(round(x, y, z, GRAY));
    for (const x of [6, 7]) for (const z of [6, 7]) b.push({ x, y: y + 3, z, w: 1, d: 1, h: 3, ci: GRAY, shape: 'cone' });
    y += 6;
    for (const dy of [0, 3, 6, 9]) b.push(round(6, y + dy, 6, GRAY));   // 天线
    return b;
  }

  // ---------- 东方明珠（三根柱子、三个球、细高比例） ----------
  function pearl() {
    const b = [];
    for (const [cx, cz] of [[1, 1], [3, 1], [2, 3]]) for (const y of [0, 3, 6, 9, 12]) b.push(round(cx, y, cz, GRAY)); // 三根柱子
    const sphere = (y, layers) => {                          // 球体：几层 3x3 的砖 + 顶上一圈斜面收圆
      for (let i = 0; i < layers; i++) b.push(brick(1, y + i * 3, 1, 3, 3, PINK));
      const ty = y + layers * 3;
      for (let x = 1; x <= 3; x++) for (let z = 1; z <= 3; z++) {
        if (x === 2 && z === 2) { b.push(brick(2, ty, 2, 1, 1, PINK)); continue; }
        const dir = z === 1 ? 3 : z === 3 ? 1 : x === 1 ? 2 : 0;
        b.push(slope(x, ty, z, 1, 1, PINK, dir));
      }
    };
    sphere(15, 2);                                            // 下球
    for (const y of [24, 27, 30, 33]) b.push(round(2, y, 2, GRAY)); // 中柱
    sphere(36, 1);                                            // 小球
    for (const y of [42, 45]) b.push(round(2, y, 2, GRAY));
    sphere(48, 2);                                            // 上球
    b.push(round(2, 57, 2, DGRAY), round(2, 60, 2, DGRAY), roundPlate(2, 63, 2, RED)); // 天线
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
    const winLayer = (y) => {                                // 四面各两扇窗，中间填实
      for (const x of [2, 3]) b.push(win(x, y, 4, 0), win(x, y, 1, 2));
      for (const z of [2, 3]) b.push(win(4, y, z, 1), win(1, y, z, 3));
      b.push(brick(2, y, 2, 2, 2, TAN), brick(2, y + 3, 2, 2, 2, TAN));
    };
    solid(9); winLayer(12); solid(18); winLayer(21); solid(27); solid(30);
    b.push(plate(1, 33, 1, 4, 4, WHITE), brick(1, 34, 1, 4, 4, WHITE));   // 钟面那一层
    for (const x of [2, 3]) b.push(roundPlate(x, 37, 1, BLACK), roundPlate(x, 37, 4, BLACK));
    for (const z of [2, 3]) b.push(roundPlate(1, 37, z, BLACK), roundPlate(4, 37, z, BLACK));
    for (const [cx, cz] of [[1, 1], [4, 1], [1, 4], [4, 4], [2, 2], [3, 2], [2, 3], [3, 3]]) b.push(roundPlate(cx, 37, cz, WHITE)); // 其余格子用白色圆板垫平
    for (let x = 1; x <= 4; x++) for (let z = 1; z <= 4; z++) b.push({ x, y: 38, z, w: 1, d: 1, h: 3, ci: DGREEN, shape: 'cone' }); // 尖顶
    for (const y of [41, 44]) for (const x of [2, 3]) for (const z of [2, 3]) b.push(round(x, y, z, DGREEN));
    for (const x of [2, 3]) for (const z of [2, 3]) b.push({ x, y: 47, z, w: 1, d: 1, h: 3, ci: DGREEN, shape: 'cone' });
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
    { id: 'ferriswheel', name: '摩天轮', cat: '游乐', build: ferriswheel, diff: 3, hangs: true },   // 轮圈、辐条、座舱挂在轮轴上——摩天轮的真实结构，也是唯一允许"脚下没东西"的模型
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
