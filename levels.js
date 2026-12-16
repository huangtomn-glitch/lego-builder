// 弹珠闯关：4 个手工设计的关卡（fixed = 预先摆好的零件，palette = 允许放进来的零件，solution = 参考答案）
// 坐标约定与 models.js 一致：x/z 以凸点为单位，y 以薄板为单位（1 块砖 = 3）。
(function () {
  'use strict';
  const b = (x, y, z, w, d, h, ci, extra) => Object.assign({ x, y, z, w, d, h, ci }, extra || {});
  const brick = (x, y, z, w, d, ci) => b(x, y, z, w, d, 3, ci);
  const slope = (x, y, z, w, d, ci, dir) => b(x, y, z, w, d, 3, ci, { shape: 'slope', dir: dir || 0 });
  const feeder = (x, y, z, dir, ci) => b(x, y, z, 2, 2, 3, ci === undefined ? 2 : ci, { shape: 'feeder', dir: dir || 0 });
  const domino = (x, y, z, dir) => b(x, y, z, 1, 1, 6, 9, { shape: 'domino', dir: dir || 0 });
  const bumper = (x, y, z) => b(x, y, z, 1, 1, 3, 0, { shape: 'bumper' });
  const target = (x, y, z) => b(x, y, z, 2, 2, 1, 9, { shape: 'target' });

  // 三级阶梯 + 出球口：x 起点的柱子上放好出球口（朝 +x），后面接 4 段下坡到底（x+2..x+10），可以用在 fixed 里
  function stairTop(x, z) {
    return [brick(x, 0, z, 2, 2, 11), brick(x, 3, z, 2, 2, 11), brick(x, 6, z, 2, 2, 11), feeder(x, 9, z, 0, 2)];
  }
  function stairSlopes(x, z) {
    return [
      brick(x + 2, 0, z, 2, 2, 11), brick(x + 2, 3, z, 2, 2, 11), brick(x + 2, 6, z, 2, 2, 11), slope(x + 2, 9, z, 2, 2, 1, 0),
      brick(x + 4, 0, z, 2, 2, 11), brick(x + 4, 3, z, 2, 2, 11), slope(x + 4, 6, z, 2, 2, 1, 0),
      brick(x + 6, 0, z, 2, 2, 11), slope(x + 6, 3, z, 2, 2, 1, 0),
      slope(x + 8, 0, z, 2, 2, 1, 0),
    ];
  }

  // 四级阶梯（出球口在 y=12）：先用 4 块砖垫起柱子
  function stairTop4(x, z) {
    return [brick(x, 0, z, 2, 2, 11), brick(x, 3, z, 2, 2, 11), brick(x, 6, z, 2, 2, 11), brick(x, 9, z, 2, 2, 11), feeder(x, 12, z, 0, 2)];
  }
  function stairSlopes4(x, z) {
    return [
      brick(x + 2, 0, z, 2, 2, 11), brick(x + 2, 3, z, 2, 2, 11), brick(x + 2, 6, z, 2, 2, 11), brick(x + 2, 9, z, 2, 2, 11), slope(x + 2, 12, z, 2, 2, 1, 0),
      brick(x + 4, 0, z, 2, 2, 11), brick(x + 4, 3, z, 2, 2, 11), brick(x + 4, 6, z, 2, 2, 11), slope(x + 4, 9, z, 2, 2, 1, 0),
      brick(x + 6, 0, z, 2, 2, 11), brick(x + 6, 3, z, 2, 2, 11), slope(x + 6, 6, z, 2, 2, 1, 0),
      brick(x + 8, 0, z, 2, 2, 11), slope(x + 8, 3, z, 2, 2, 1, 0),
      slope(x + 10, 0, z, 2, 2, 1, 0),
    ];
  }

  window.LEGO_LEVELS = [
    {
      id: 'L1', name: '第一滴', nameEn: 'First Drop',
      goal: '用砖和斜坡把球从高处接下来，送到终点靶', goalEn: 'Use bricks and slopes to guide the ball down to the target',
      hint: '每段斜坡下面都要垫柱子，斜坡的斜面朝球滚去的方向', hintEn: 'Each slope needs a pillar under it; the ramp faces the way the ball rolls',
      par: 10, palette: ['brick', 'slope'], start: 'slope',
      fixed: [...stairTop(-8, -1), target(6, 0, -1)],
      solution: stairSlopes(-8, -1),
    },
    {
      id: 'L2', name: '骨牌阵', nameEn: 'Domino Row',
      goal: '球会从斜坡冲下来，在它减速之前摆上一排多米诺，一路推到终点靶', goalEn: 'Set up a row of dominoes where the ball arrives, so the chain carries on to the target',
      hint: '多米诺在平地上前后相邻摆成一排，球从哪边来就朝哪边倒', hintEn: 'Place the dominoes side by side on the flat, facing the ball',
      par: 4, palette: ['domino', 'slope', 'brick'], start: 'domino',
      fixed: [...stairTop(-8, -1), ...stairSlopes(-8, -1), target(7, 0, -1)],
      solution: [domino(3, 0, 0), domino(4, 0, 0), domino(5, 0, 0), domino(6, 0, 0)],
    },
    {
      id: 'L3', name: '弹回来', nameEn: 'Bounce Back',
      goal: '出球口就在地上、终点靶在身后：放一块弹跳板，让球撞上去弹回靶心', goalEn: 'The feeder is on the ground and the target is behind it: put a bumper in the way and bounce the ball back',
      hint: '弹跳板放在球滚过去的那条线上，离出球口三格左右', hintEn: 'Put the bumper on the ball\u2019s path, about three studs in front of the feeder',
      par: 1, palette: ['bumper', 'domino', 'brick', 'slope'], start: 'bumper',
      fixed: [feeder(0, 0, -1, 0, 2), target(-3, 0, -1)],
      solution: [bumper(3, 0, 0)],
    },
    {
      id: 'L4', name: '高塔', nameEn: 'High Tower',
      goal: '这关塔更高、坡更长：球冲得更远，一路修到终点靶', goalEn: 'A taller tower and a longer way down: keep the ball rolling all the way to the target',
      hint: '比上一座塔多垫一层，五段斜坡一级一级接下去', hintEn: 'One layer taller than the last tower — five slopes stepping down',
      par: 15, palette: ['brick', 'slope', 'domino', 'bumper'], start: 'slope',
      fixed: [...stairTop4(-8, -1), target(8, 0, -1)],
      solution: stairSlopes4(-8, -1),
    },
    {
      id: 'L5', name: '终局', nameEn: 'Finale',
      goal: '一边弹回来、一边推倒骨牌，最后滚进靶心：把三样东西都放对', goalEn: 'Bounce, topple and roll: put all three pieces in the right place',
      hint: '弹跳板在右，骨牌在出球口和终点靶之间，排成一排', hintEn: 'Bumper on the right, dominoes in a row between the feeder and the target',
      par: 4, palette: ['bumper', 'domino', 'brick', 'slope'], start: 'bumper',
      fixed: [feeder(0, 0, -1, 0, 2), target(-5, 0, -1)],
      solution: [bumper(3, 0, 0), domino(-1, 0, 0), domino(-2, 0, 0), domino(-3, 0, 0)],
    },
  ];
})();
