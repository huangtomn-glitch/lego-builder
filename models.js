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
