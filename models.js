// 模型库：每个模型是一个函数，返回积木列表 {x, y, z, w, d, h, ci}
// 颜色索引与 main.js 的 COLORS 一致：
// 红0 橙1 黄2 绿3 蓝4 浅蓝5 紫6 粉7 棕8 白9 黑10 灰11 深灰12 米13 青柠14 深蓝15
window.LEGO_MODELS = (function () {
  const RED = 0, ORANGE = 1, YELLOW = 2, LBLUE = 5, BROWN = 8, WHITE = 9, BLACK = 10, GRAY = 11, DGRAY = 12, TAN = 13;
  const brick = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 3, ci });
  const plate = (x, y, z, w, d, ci) => ({ x, y, z, w, d, h: 1, ci });

  // 砌一层墙：cells 是要盖的格子，open 是留空的格子（门窗）。
  // 相邻两格合并成一块 2 格砖；stagger 时先单独放第一格，让上下层接缝错开。
  function wall(cells, open, y, place, stagger) {
    let free = cells.filter(c => !open.has(c));
    if (stagger && free.length) { place(free[0], 1, y); free = free.slice(1); }
    let cur = null, prev = null;
    const runs = [];
    for (const c of free) {
      if (cur && c === prev + 1 && cur.length < 2) cur.push(c); else { cur = [c]; runs.push(cur); }
      prev = c;
    }
    for (const r of runs) place(r[0], r.length, y);
  }
  const range = (a, b) => { const o = []; for (let i = a; i < b; i++) o.push(i); return o; };

  // 把模型挪到底板正中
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
    for (const x of [1, 3, 5]) b.push(brick(x, 0, 1, 2, 4, YELLOW));             // 脚下层
    for (const x of [0, 2, 4, 6]) for (const z of [0, 3]) b.push(brick(x, 3, z, 2, 3, YELLOW)); // 身体
    for (const x of [0, 2, 4, 6]) b.push(brick(x, 6, 1, 2, 4, YELLOW));
    b.push(brick(-2, 6, 2, 2, 2, YELLOW));                                       // 尾巴
    b.push(brick(0, 9, 1, 2, 4, WHITE), brick(2, 9, 1, 2, 4, WHITE));             // 翅膀
    b.push(brick(4, 9, 1, 2, 4, YELLOW), brick(6, 9, 1, 2, 4, YELLOW));           // 头
    b.push(brick(0, 12, 1, 2, 4, YELLOW), brick(2, 12, 1, 2, 4, YELLOW));         // 背
    b.push(brick(4, 12, 1, 2, 4, YELLOW), brick(6, 12, 1, 2, 4, YELLOW));         // 头
    b.push(brick(8, 12, 2, 2, 2, ORANGE));                                       // 嘴
    b.push(brick(4, 15, 1, 2, 4, YELLOW), brick(6, 15, 1, 2, 4, YELLOW));         // 头顶
    b.push(plate(6, 18, 1, 1, 1, BLACK), plate(6, 18, 4, 1, 1, BLACK));           // 眼睛
    return b;
  }

  // ---------- 小狗（坐姿，朝 +x） ----------
  function dog() {
    const b = [];
    for (const y of [0, 3, 6]) for (const x of [0, 2, 4]) b.push(brick(x, y, 0, 2, 4, TAN)); // 身体
    b.push(brick(6, 0, 1, 2, 2, WHITE));                                         // 前爪
    b.push(brick(-1, 3, 1, 1, 2, TAN));                                          // 尾巴
    for (const y of [9, 12]) for (const x of [2, 4, 6]) b.push(brick(x, y, 0, 2, 4, TAN)); // 头
    b.push(brick(8, 9, 1, 2, 2, BROWN));                                         // 吻部
    b.push(brick(10, 9, 1, 1, 2, BLACK));                                        // 鼻子
    b.push(brick(2, 15, 0, 2, 1, BROWN), brick(2, 15, 3, 2, 1, BROWN));           // 耳朵
    b.push(plate(6, 15, 0, 1, 1, BLACK), plate(6, 15, 3, 1, 1, BLACK));           // 眼睛
    return b;
  }

  // ---------- 小房子 8x6 ----------
  function house() {
    const b = [];
    const W = 8, D = 6, LAYERS = 4;
    const xs = range(0, W), zs = range(1, D - 1);
    for (let L = 0; L < LAYERS; L++) {
      const y = L * 3, odd = L % 2 === 1;
      // 前墙 z=D-1：门(下两层) 和门上的窗(上两层) 都在 x3-4
      wall(xs, new Set([3, 4]), y, (a, len, yy) => b.push(brick(a, yy, D - 1, len, 1, TAN)), odd);
      // 后墙 z=0：上层一个窗
      wall(xs, L >= 2 ? new Set([3, 4]) : new Set(), y, (a, len, yy) => b.push(brick(a, yy, 0, len, 1, TAN)), odd);
      // 左右墙：上层各一个窗
      const sideOpen = L >= 2 ? new Set([2, 3]) : new Set();
      wall(zs, sideOpen, y, (a, len, yy) => b.push(brick(0, yy, a, 1, len, TAN)), odd);
      wall(zs, sideOpen, y, (a, len, yy) => b.push(brick(W - 1, yy, a, 1, len, TAN)), odd);
    }
    b.push(brick(3, 0, D - 1, 2, 1, BROWN), brick(3, 3, D - 1, 2, 1, BROWN));   // 门
    b.push(brick(3, 6, D - 1, 2, 1, LBLUE), brick(3, 9, D - 1, 2, 1, LBLUE));  // 门上的窗
    b.push(brick(3, 6, 0, 2, 1, LBLUE), brick(3, 9, 0, 2, 1, LBLUE));          // 后窗
    b.push(brick(0, 6, 2, 1, 2, LBLUE), brick(0, 9, 2, 1, 2, LBLUE));          // 左窗
    b.push(brick(W - 1, 6, 2, 1, 2, LBLUE), brick(W - 1, 9, 2, 1, 2, LBLUE));  // 右窗
    // 人字屋顶（阶梯式）
    const ry = LAYERS * 3;
    const roof = [[-1, 8], [0, 6], [1, 4], [2, 2]];
    roof.forEach(([z0, d], i) => {
      const y = ry + i * 3;
      b.push(brick(-1, y, z0, 4, d, RED), brick(3, y, z0, 4, d, RED), brick(7, y, z0, 2, d, RED));
    });
    b.push(brick(5, ry + 12, 2, 2, 2, DGRAY), plate(5, ry + 15, 2, 2, 2, DGRAY)); // 烟囱
    b.push(plate(3, 0, D, 2, 1, GRAY), plate(3, 0, D + 1, 2, 1, GRAY));          // 门前小路
    return b;
  }

  // ---------- 城堡 12x12 ----------
  function castle() {
    const b = [];
    const towers = [[0, 0], [9, 0], [0, 9], [9, 9]];
    for (const [tx, tz] of towers) {
      for (let L = 0; L < 4; L++) {
        const y = L * 3;
        if (L % 2 === 0) b.push(brick(tx, y, tz, 1, 3, GRAY), brick(tx + 1, y, tz, 2, 3, GRAY));
        else b.push(brick(tx, y, tz, 3, 1, GRAY), brick(tx, y, tz + 1, 3, 2, GRAY));
      }
      for (const [cx, cz] of [[0, 0], [2, 0], [0, 2], [2, 2]]) b.push(brick(tx + cx, 12, tz + cz, 1, 1, GRAY)); // 城垛
    }
    const xs = range(3, 9);
    for (let L = 0; L < 3; L++) {
      const y = L * 3, odd = L % 2 === 1;
      const gate = L <= 1 ? new Set([5, 6]) : new Set();
      wall(xs, gate, y, (a, len, yy) => b.push(brick(a, yy, 10, len, 1, GRAY)), odd);   // 前墙(带城门)
      wall(xs, new Set(), y, (a, len, yy) => b.push(brick(a, yy, 1, len, 1, GRAY)), odd); // 后墙
      wall(xs, new Set(), y, (a, len, yy) => b.push(brick(1, yy, a, 1, len, GRAY)), odd); // 左墙
      wall(xs, new Set(), y, (a, len, yy) => b.push(brick(10, yy, a, 1, len, GRAY)), odd); // 右墙
    }
    for (const c of [3, 5, 7]) {                                                      // 墙上的城垛
      b.push(brick(c, 9, 10, 1, 1, GRAY), brick(c, 9, 1, 1, 1, GRAY));
      b.push(brick(1, 9, c, 1, 1, GRAY), brick(10, 9, c, 1, 1, GRAY));
    }
    b.push(brick(5, 0, 10, 2, 1, BROWN), brick(5, 3, 10, 2, 1, BROWN));              // 城门
    b.push(brick(10, 12, 10, 1, 1, RED), plate(10, 15, 10, 1, 1, RED));              // 旗子
    return b;
  }

  // ---------- 小汽车（朝 +x） ----------
  function car() {
    const b = [];
    for (const x of [0, 2, 4, 6]) b.push(brick(x, 0, 1, 2, 2, RED));                 // 底盘
    for (const [x, z] of [[1, 0], [5, 0], [1, 3], [5, 3]]) b.push(brick(x, 0, z, 2, 1, BLACK)); // 轮子
    for (const x of [0, 2, 4, 6]) b.push(brick(x, 3, 0, 2, 4, RED));                 // 车身
    b.push(brick(2, 6, 0, 2, 4, LBLUE), brick(4, 6, 0, 2, 4, LBLUE));                 // 车窗
    b.push(brick(2, 9, 0, 2, 4, RED), brick(4, 9, 0, 2, 4, RED));                     // 车顶
    b.push(plate(7, 6, 0, 1, 1, YELLOW), plate(7, 6, 3, 1, 1, YELLOW));              // 车灯
    b.push(plate(8, 0, 1, 1, 2, GRAY));                                              // 保险杠
    return b;
  }

  // ---------- 小火箭 ----------
  function rocket() {
    const b = [];
    b.push(brick(-1, 0, 1, 1, 2, RED), brick(4, 0, 1, 1, 2, RED));                  // 尾翼
    b.push(brick(1, 0, -1, 2, 1, RED), brick(1, 0, 4, 2, 1, RED));
    const quad = (y, ci) => { for (const [x, z] of [[0, 0], [2, 0], [0, 2], [2, 2]]) b.push(brick(x, y, z, 2, 2, ci)); };
    quad(0, WHITE); quad(3, WHITE);
    b.push(brick(0, 6, 0, 2, 2, WHITE), brick(2, 6, 0, 2, 2, WHITE), brick(0, 6, 2, 2, 2, WHITE));
    b.push(brick(2, 6, 2, 1, 1, WHITE), brick(2, 6, 3, 1, 1, WHITE), brick(3, 6, 2, 1, 1, WHITE));
    b.push(brick(3, 6, 3, 1, 1, LBLUE));                                            // 舷窗
    quad(9, RED);                                                                   // 红环
    quad(12, WHITE);
    b.push(brick(1, 15, 1, 2, 2, RED), brick(1, 18, 1, 2, 2, RED));                 // 弹头
    b.push(plate(1, 21, 1, 2, 2, RED), plate(1, 22, 1, 2, 2, RED));
    return b;
  }

  const list = [
    { id: 'duck', name: '小黄鸭', cat: '动物', build: duck },
    { id: 'dog', name: '小狗', cat: '动物', build: dog },
    { id: 'house', name: '小房子', cat: '建筑', build: house },
    { id: 'castle', name: '城堡', cat: '建筑', build: castle },
    { id: 'car', name: '小汽车', cat: '交通', build: car },
    { id: 'rocket', name: '小火箭', cat: '交通', build: rocket },
  ];
  for (const m of list) {
    m.bricks = center(m.build());
    delete m.build;
    m.diff = m.bricks.length <= 30 ? 1 : m.bricks.length <= 70 ? 2 : 3;
  }
  return list;
})();
