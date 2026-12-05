// 猜一猜 —— 给 3 岁孩子：看 3 条特征，猜是哪个东西（3 选 1）
// 单文件：图标 + 题库 + 出题 + 界面。main.js 只负责挂一个标签页和提供一个 LEGO_FX 音频接口。
window.LEGO_CARDS_DATA = (function () {
  const STROKE = '#2b2b2b';
  const W = (inner) => '<svg viewBox="0 0 100 100" fill="none" stroke="' + STROKE +
    '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">' + inner + '</svg>';
  const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 4) + '" fill="' + (c || '#333') + '" stroke="none"/>';

  // ---------- 36 个特征图标 ----------
  // 每条特征 = 一张图 + 一句话。同一条特征可以被多个物品共用（例如"圆圆的"）。
  const ICONS = {
    round: W('<circle cx="50" cy="50" r="30" fill="#fff"/>'),
    long:  W('<rect x="12" y="38" width="76" height="26" rx="13" fill="#fff"/>'),
    red:   W('<path d="M50 14c15 0 27 12 27 27 0 17-13 28-27 36C36 69 23 58 23 41c0-15 12-27 27-27Z" fill="#e63946"/>'),
    yellow:W('<path d="M50 14c15 0 27 12 27 27 0 17-13 28-27 36C36 69 23 58 23 41c0-15 12-27 27-27Z" fill="#f5cd2f"/>'),
    green: W('<path d="M50 14c15 0 27 12 27 27 0 17-13 28-27 36C36 69 23 58 23 41c0-15 12-27 27-27Z" fill="#4caf50"/>'),
    orange:W('<path d="M50 14c15 0 27 12 27 27 0 17-13 28-27 36C36 69 23 58 23 41c0-15 12-27 27-27Z" fill="#f4931e"/>'),
    white: W('<rect x="10" y="10" width="80" height="80" rx="12" fill="#c8cfd6" stroke="none"/><path d="M50 20c13 0 23 10 23 23 0 14-11 24-23 31C38 67 27 57 27 43c0-13 10-23 23-23Z" fill="#fff"/>'),
    wheel: W('<circle cx="50" cy="50" r="30" fill="#333"/><circle cx="50" cy="50" r="12" fill="#b8c0c7"/>'),
    window:W('<rect x="16" y="22" width="68" height="56" rx="6" fill="#bfe3f7"/><path d="M50 22v56M16 50h68"/>'),
    legs:  W('<path d="M18 52c0-14 12-22 34-22 20 0 32 8 32 20 0 6-4 8-10 8H26c-5 0-8-2-8-6Z" fill="#c8a06a"/><path d="M26 58v22M44 58v22M64 58v22M80 58v22" stroke-width="9"/><path d="M18 82h16M36 82h16M56 82h16M72 82h16" stroke-width="8"/><path d="M18 34c-6-6-6-12-2-16 4 4 8 8 10 14" fill="#c8a06a" stroke="none"/>'),
    tail:  W('<path d="M28 40c-14 6-16 22-8 34 6 8 18 10 26 4" fill="#c8a06a"/><path d="M40 52c6-16 18-26 32-28" stroke="#c8a06a" stroke-width="14"/><circle cx="76" cy="20" r="13" fill="#e8d3b5"/>'),
    wing:  W('<path d="M20 62c22-28 50-32 66-24-8 20-32 32-56 30Z" fill="#fff"/><path d="M12 78h20M8 68h12" stroke="#9aa4ad"/>'),
    fur:   W('<path d="M24 68c-11 0-15-13-6-19-2-13 11-19 19-15 4-10 21-10 25 0 13-4 21 8 15 19 9 6 5 19-6 19Z" fill="#fff"/><path d="M36 46l4 6M50 42l4 6M64 46l4 6" stroke="#9aa4ad" stroke-width="5"/>'),
    whisker:W('<circle cx="50" cy="56" r="17" fill="#fff"/><path d="M33 50H8M33 60H8M67 50h25M67 60h25" stroke-width="5"/>'),
    trunk: W('<circle cx="60" cy="34" r="22" fill="#b8c0c7"/><path d="M46 46c-7 14-8 27 2 35 10 8 19 0 14-11" stroke="#b8c0c7" stroke-width="13"/><path d="M40 26c-11 2-15 12-11 21" stroke="#9aa4ad" stroke-width="9"/>' + dot(66, 28)),
    'ear-pointy': W('<path d="M18 62L16 22l26 18" fill="#fff"/><path d="M82 62l2-40-26 18" fill="#fff"/><path d="M18 62c0 18 14 28 32 28s32-10 32-28" fill="none"/>'),
    'ear-long': W('<path d="M38 86c-12-18-12-46 0-62 8-12 16-6 14 10-3 16-5 36-5 52" fill="#fff"/><path d="M62 86c12-18 12-46 0-62-8-12-16-6-14 10 3 16 5 36 5 52" fill="#fff"/>'),
    water: W('<path d="M10 54c8-8 16-8 24 0s16 8 24 0 16-8 24 0" stroke="#3aa0d8" stroke-width="8"/><path d="M10 74c8-8 16-8 24 0s16 8 24 0 16-8 24 0" stroke="#3aa0d8" stroke-width="8"/>'),
    fin:   W('<path d="M10 76c8-6 16-6 24 0s16 6 24 0 16-6 24 0" stroke="#3aa0d8" stroke-width="6"/><path d="M30 62c2-20 12-32 22-32 9 0 12 10 8 24-2 6-6 9-10 8" fill="#3aa0d8"/><path d="M36 54l9-4M42 42l8-3" stroke="#fff" stroke-width="3"/>'),
    seed:  W('<ellipse cx="34" cy="38" rx="6" ry="9" fill="#333" stroke="none" transform="rotate(-20 34 38)"/><ellipse cx="62" cy="34" rx="6" ry="9" fill="#333" stroke="none" transform="rotate(15 62 34)"/><ellipse cx="48" cy="60" rx="6" ry="9" fill="#333" stroke="none" transform="rotate(5 48 60)"/><ellipse cx="72" cy="64" rx="6" ry="9" fill="#333" stroke="none" transform="rotate(-10 72 64)"/><ellipse cx="26" cy="66" rx="6" ry="9" fill="#333" stroke="none" transform="rotate(20 26 66)"/>'),
    leaf:  W('<path d="M28 72C28 42 54 24 82 22c2 26-20 50-46 52Z" fill="#4caf50"/><path d="M28 72L68 32"/>'),
    stem:  W('<circle cx="50" cy="64" r="26" fill="#e63946"/><rect x="46" y="14" width="9" height="28" rx="4" fill="#8d5524" stroke="none"/><path d="M55 22c11-6 18-4 21 2-8 6-15 6-21 2" fill="#4caf50" stroke="none"/>'),
    peel:  W('<path d="M18 20c12 0 20 10 22 24 2 14 6 26 12 34" fill="#f5cd2f"/><path d="M82 20c-12 0-20 10-22 24-2 14-6 26-12 34" fill="#f5cd2f"/><path d="M50 44c8 8 10 20 8 34" fill="#fff3d6" stroke-width="5"/>'),
    shell: W('<path d="M20 68c0-24 13-40 30-40s30 16 30 40Z" fill="#fff3d6"/><path d="M26 64h48M32 52h36M40 40h20"/>'),
    sound: W('<path d="M22 38v24h14l16 14V24L36 38Z" fill="#fff"/><path d="M64 38c6 7 6 17 0 24M74 30c12 12 12 28 0 40" stroke="#f4931e" stroke-width="6"/>'),
    fast:  W('<path d="M12 32h34M8 50h44M12 68h34" stroke="#f4931e" stroke-width="9"/><path d="M64 26l22 24-22 24" stroke="#f4931e" stroke-width="9"/>'),
    rain:  W('<path d="M26 34l-8 18M50 34l-8 18M74 34l-8 18" stroke="#3aa0d8" stroke-width="9"/><path d="M16 62l-6 16M42 62l-6 16M68 62l-6 16" stroke="#3aa0d8" stroke-width="7"/>'),
    handle:W('<rect x="18" y="34" width="46" height="52" rx="9" fill="#fff"/><path d="M64 46c16-2 20 8 18 16-2 8-8 12-18 10" stroke-width="9"/>'),
    roll:  W('<path d="M8 86h80" stroke-width="6"/><circle cx="32" cy="60" r="19" fill="#fff"/><path d="M56 60h24M70 50l10 10-10 10" stroke="#3aa0d8" stroke-width="6"/>'),
    candle:W('<rect x="42" y="36" width="16" height="46" rx="5" fill="#fff"/><path d="M42 36c0-7 16-7 16 0"/><path d="M50 26c6-6 6-13 0-18-6 5-6 12 0 18Z" fill="#f4931e" stroke="none"/>'),
    pair:  W('<ellipse cx="26" cy="40" rx="12" ry="17" fill="#fff"/><path d="M14 58c0 12 6 22 12 22s12-10 12-22" fill="#fff"/><ellipse cx="72" cy="40" rx="12" ry="17" fill="#fff"/><path d="M60 58c0 12 6 22 12 22s12-10 12-22" fill="#fff"/>'),
    foot:  W('<path d="M30 78c-8-10-8-30 4-36 9-5 15 1 15 11 0 8 5 12 13 14 8 2 9 9 3 11Z" fill="#fff"/><path d="M36 40l2 6M46 38l2 6" stroke="#9aa4ad" stroke-width="5"/>'),
    head:  W('<path d="M62 16c-18-4-36 8-36 28 0 12 8 16 8 24v14h24V66c12-2 20-12 20-24 0-12-8-20-16-26Z" fill="#fff"/><path d="M42 44c0-8 6-12 12-10" fill="#c8a06a" stroke="none"/>' + dot(58, 44) + '<path d="M26 34c8-8 20-10 28-6" stroke="#9aa4ad" stroke-width="4"/>'),
    sun:   W('<circle cx="50" cy="50" r="16" fill="#f5cd2f"/><path d="M50 14v12M50 74v12M14 50h12M74 50h12M25 25l9 9M66 66l9 9M75 25l-9 9M34 66l-9 9" stroke="#f5cd2f" stroke-width="6"/>'),
    brush: W('<rect x="28" y="14" width="44" height="32" rx="8" fill="#fff"/><path d="M32 46v28M44 46v32M56 46v32M68 46v28" stroke-width="7"/>'),
    drop:  W('<path d="M50 16c15 19 24 30 24 41a24 24 0 0 1-48 0c0-11 9-22 24-41Z" fill="#3aa0d8"/>'),
    bounce:W('<path d="M6 86h88" stroke-width="6"/><circle cx="26" cy="66" r="15" fill="#fff"/><path d="M46 60c8-26 24-34 40-30" stroke="#3aa0d8" stroke-width="6" stroke-dasharray="2 9"/><path d="M72 22l14 8-6 13" stroke="#3aa0d8" stroke-width="6"/>')
  };

  // ---------- 24 个物品 ----------
  const ART = {
    dog: W('<ellipse cx="50" cy="54" rx="26" ry="24" fill="#c8a06a"/><path d="M26 40c-11-6-13 5-9 15 4 8 13 8 15 2" fill="#8d5524"/><path d="M74 40c11-6 13 5 9 15-4 8-13 8-15 2" fill="#8d5524"/><ellipse cx="50" cy="66" rx="14" ry="10" fill="#fff3d6"/>' + dot(40, 48) + dot(60, 48) + '<ellipse cx="50" cy="62" rx="5" ry="4" fill="#333" stroke="none"/><path d="M50 66v6M44 74c3 3 9 3 12 0" stroke-width="4"/>'),
    cat:  W('<path d="M27 36L22 16l18 11" fill="#b8c0c7"/><path d="M73 36l5-20-18 11" fill="#b8c0c7"/><circle cx="50" cy="54" r="24" fill="#b8c0c7"/><path d="M24 54H8M24 62H8M76 54h16M76 62h16" stroke-width="5"/>' + dot(42, 50) + dot(58, 50) + '<path d="M46 62h8l-4 4Z" fill="#e63946" stroke="none"/>'),
    elephant: W('<ellipse cx="56" cy="48" rx="26" ry="25" fill="#b8c0c7"/><path d="M76 40c10-3 16 4 16 15 0 10-6 17-13 17" stroke="#b8c0c7" stroke-width="13"/><path d="M42 34c-16 0-24 12-22 26 2 12 13 12 15 0 2-14 7-20 15-20Z" fill="#9aa4ad"/>' + dot(54, 40)),
    fish: W('<path d="M16 52c14-16 34-18 48-8 5 4 5 12 0 16-14 10-34 8-48-8Z" fill="#f4931e"/><path d="M64 44l18-13v38L64 56Z" fill="#f4931e"/>' + dot(32, 46) + '<path d="M34 56c8 5 16 5 24 0" stroke-width="4"/>'),
    bird: W('<circle cx="44" cy="50" r="21" fill="#3aa0d8"/><path d="M56 42l20-6v14Z" fill="#f4931e"/><path d="M40 44c11 2 17 10 15 19-10 2-19-6-21-13Z" fill="#fff"/><path d="M30 44c-9-2-13-8-11-14" stroke-width="6"/>' + dot(38, 44)),
    rabbit: W('<circle cx="50" cy="62" r="22" fill="#fff"/><ellipse cx="40" cy="28" rx="8" ry="20" fill="#fff"/><ellipse cx="60" cy="28" rx="8" ry="20" fill="#fff"/>' + dot(43, 58) + dot(57, 58) + '<path d="M46 68h8" stroke="#e63946" stroke-width="5"/>'),
    apple: W('<path d="M50 32c-15-9-29 2-29 21 0 18 14 35 29 35s29-17 29-35c0-19-14-30-29-21Z" fill="#e63946"/><path d="M50 32V16"/><path d="M50 24c7-9 16-9 21-5-4 9-13 11-21 5Z" fill="#4caf50" stroke="none"/>'),
    banana: W('<path d="M22 28c0 31 19 48 46 48 13 0 15-9 6-11-17-5-32-17-36-39-2-7-16-6-16 2Z" fill="#f5cd2f"/><path d="M30 32c4 20 17 32 34 37" stroke="#c9a61a" stroke-width="4"/>'),
    watermelon: W('<path d="M50 24L88 70H12Z" fill="#4caf50"/><path d="M50 36L78 68H22Z" fill="#e63946"/>' + dot(50, 54, 5) + dot(38, 62, 5) + dot(62, 62, 5)),
    carrot: W('<path d="M50 90L30 40h40Z" fill="#f4931e"/><path d="M38 40l-9-16M50 40V16M62 40l9-16" stroke="#4caf50" stroke-width="8"/><path d="M44 54h12M46 68h8" stroke="#c9751a" stroke-width="4"/>'),
    egg:  W('<ellipse cx="50" cy="54" rx="26" ry="33" fill="#fff3d6"/>'),
    cake: W('<rect x="18" y="54" width="64" height="28" rx="7" fill="#f08ebc"/><rect x="23" y="40" width="54" height="16" rx="7" fill="#fff3d6"/><path d="M50 40V28"/><path d="M50 24c6-6 6-13 0-18-6 5-6 12 0 18Z" fill="#f4931e" stroke="none"/>'),
    car:  W('<path d="M14 64h72l-7-20H36l-10 12H14Z" fill="#e63946"/><path d="M42 48h14v12H36Z" fill="#bfe3f7"/><circle cx="32" cy="72" r="9" fill="#333"/><circle cx="68" cy="72" r="9" fill="#333"/>'),
    bus:  W('<rect x="12" y="32" width="76" height="36" rx="9" fill="#f5cd2f"/><rect x="20" y="40" width="14" height="11" rx="3" fill="#bfe3f7"/><rect x="40" y="40" width="14" height="11" rx="3" fill="#bfe3f7"/><rect x="60" y="40" width="14" height="11" rx="3" fill="#bfe3f7"/><circle cx="30" cy="72" r="9" fill="#333"/><circle cx="70" cy="72" r="9" fill="#333"/>'),
    plane: W('<path d="M10 56c0-7 8-11 21-11h39l17-12v34L70 66H31C18 66 10 63 10 56Z" fill="#fff"/><path d="M46 45L30 22h15l19 23Z" fill="#b8c0c7"/><path d="M46 66l-8 14h10l10-14" fill="#b8c0c7"/>' + dot(26, 54, 4, '#3aa0d8')),
    train: W('<path d="M6 84h88" stroke-width="6"/><rect x="8" y="44" width="34" height="26" rx="6" fill="#e63946"/><rect x="14" y="26" width="13" height="18" rx="3" fill="#333"/><rect x="48" y="48" width="40" height="22" rx="5" fill="#f5cd2f"/><path d="M20 22c0-6 9-6 9-13" stroke="#c8cfd6" stroke-width="5"/><circle cx="18" cy="72" r="7" fill="#333"/><circle cx="32" cy="72" r="7" fill="#333"/><circle cx="56" cy="72" r="7" fill="#333"/><circle cx="78" cy="72" r="7" fill="#333"/>'),
    bike: W('<circle cx="26" cy="64" r="17" stroke-width="6"/><circle cx="74" cy="64" r="17" stroke-width="6"/><path d="M26 64l15-26h17l16 26M41 38h17"/><path d="M50 38l-4-13h13" stroke-width="6"/>'),
    ship: W('<path d="M16 60h68l-11 20H27Z" fill="#e63946"/><path d="M50 60V16"/><path d="M50 22l24 30H50Z" fill="#fff"/><path d="M14 88c8-7 15-7 23 0s15 7 23 0 15-7 23 0" stroke="#3aa0d8" stroke-width="6"/>'),
    umbrella: W('<path d="M12 54c0-23 17-36 38-36s38 13 38 36c-6-7-13-7-19 0-6-7-13-7-19 0-6-7-13-7-19 0-6-7-13-7-19 0Z" fill="#e63946"/><path d="M50 18v56c0 11 14 13 16 2"/>'),
    toothbrush: W('<rect x="16" y="18" width="50" height="14" rx="7" fill="#fff"/><path d="M20 18v-9M28 18v-9M36 18v-9M44 18v-9M52 18v-9" stroke-width="5"/><path d="M60 32v44h-9V32Z" fill="#3aa0d8"/>'),
    cup:  W('<path d="M26 32h40v32c0 8-9 14-20 14s-20-6-20-14Z" fill="#fff"/><path d="M66 40c11 0 13 16 2 17" stroke-width="7"/><path d="M34 46h24" stroke="#3aa0d8" stroke-width="6"/><path d="M32 32h28" stroke-width="5"/>'),
    shoe: W('<path d="M16 64c0-10 9-15 20-15 9 0 11 6 20 9 10 3 22 3 28 9 6 6 3 13-7 13H22c-4 0-6-4-6-16Z" fill="#e63946"/><path d="M34 58c6 4 10 9 10 13" stroke-width="5"/><path d="M16 80h68" stroke-width="8"/>'),
    ball: W('<circle cx="50" cy="50" r="31" fill="#fff"/><path d="M20 44c20-10 40-10 60 0" stroke="#e63946" stroke-width="8"/><path d="M24 62c16 10 36 10 52 0" stroke="#3aa0d8" stroke-width="8"/>'),
    hat:  W('<path d="M10 68h80" stroke-width="13"/><path d="M26 68c0-25 9-40 24-40s24 15 24 40" fill="#3aa0d8"/><path d="M24 54h52" stroke="#fff" stroke-width="8"/>')
  };

  // ---------- 特征词（图和话分开：同一个图标在不同物品上说法不同） ----------
  const FEATS = {
    round:  ['圆圆的', 'round'],
    long:   ['长长的', 'long'],
    red:    ['红色的', 'red'],
    yellow: ['黄色的', 'yellow'],
    green:  ['绿色的', 'green'],
    orange: ['橙色的', 'orange'],
    white:  ['白色的', 'white'],
    wheel:  ['有轮子', 'it has wheels'],
    window: ['有窗户', 'it has windows'],
    legs:   ['四条腿', 'four legs'],
    tail:   ['有尾巴', 'a tail'],
    wing:   ['会飞', 'it flies'],
    fur:    ['毛茸茸的', 'fluffy'],
    whisker:['有胡须', 'whiskers'],
    'ear-pointy': ['尖尖的耳朵', 'pointy ears'],
    trunk:  ['有长鼻子', 'a long trunk'],
    'ear-long': ['长耳朵', 'long ears'],
    water:  ['在水里', 'it is in the water'],
    fin:    ['有鳍', 'fins'],
    seed:   ['有籽', 'seeds inside'],
    leaf:   ['有叶子', 'green leaves'],
    stem:   ['有个柄', 'a stalk'],
    peel:   ['要剥皮', 'you peel it'],
    shell:  ['有硬壳', 'a hard shell'],
    sound:  ['会叫', 'it makes a sound'],
    fast:   ['跑得快', 'it goes fast'],
    rain:   ['下雨天用', 'for rainy days'],
    handle: ['有把手', 'a handle'],
    roll:   ['会滚', 'it rolls'],
    candle: ['上面有蜡烛', 'a candle on top'],
    pair:   ['是一双', 'a pair'],
    foot:   ['穿在脚上', 'you wear them on your feet'],
    head:   ['戴在头上', 'you wear it on your head'],
    sun:    ['遮太阳', 'for sunny days'],
    brush:  ['有刷毛', 'bristles'],
    drop:   ['能装水', 'it holds water'],
    bounce: ['会弹起来', 'it bounces']
  };

  // ---------- 题库：24 个真实世界的常见东西 ----------
  // 每条特征来自不同维度（形状 / 颜色 / 部位 / 用途），3 条合在一起指向唯一一个物品
  const ITEMS = [
    { id: 'dog',      cat: 'animal', zh: '小狗',    en: 'Dog',      feats: ['fur', 'legs', 'sound'] },
    { id: 'cat',      cat: 'animal', zh: '小猫',    en: 'Cat',      feats: ['ear-pointy', 'fur', 'tail'] },
    { id: 'elephant', cat: 'animal', zh: '大象',    en: 'Elephant', feats: ['trunk', 'legs', 'sound'] },
    { id: 'fish',     cat: 'animal', zh: '小鱼',    en: 'Fish',     feats: ['water', 'tail', 'fin'] },
    { id: 'bird',     cat: 'animal', zh: '小鸟',    en: 'Bird',     feats: ['wing', 'sound', 'tail'] },
    { id: 'rabbit',   cat: 'animal', zh: '兔子',    en: 'Rabbit',   feats: ['ear-long', 'fur', 'legs'] },

    { id: 'apple',      cat: 'food', zh: '苹果',   en: 'Apple',      feats: ['round', 'red', 'stem'] },
    { id: 'banana',     cat: 'food', zh: '香蕉',   en: 'Banana',     feats: ['long', 'yellow', 'peel'] },
    { id: 'watermelon', cat: 'food', zh: '西瓜',   en: 'Watermelon', feats: ['green', 'seed', 'round'] },
    { id: 'carrot',     cat: 'food', zh: '胡萝卜', en: 'Carrot',     feats: ['long', 'orange', 'leaf'] },
    { id: 'egg',        cat: 'food', zh: '鸡蛋',   en: 'Egg',        feats: ['round', 'white', 'shell'] },
    { id: 'cake',       cat: 'food', zh: '蛋糕',   en: 'Cake',       feats: ['round', 'candle', 'white'] },

    { id: 'car',  cat: 'vehicle', zh: '小汽车', en: 'Car',   feats: ['wheel', 'window', 'fast'] },
    { id: 'bus',  cat: 'vehicle', zh: '公交车', en: 'Bus',   feats: ['wheel', 'window', 'long'] },
    { id: 'plane',cat: 'vehicle', zh: '飞机',   en: 'Plane', feats: ['wing', 'window', 'fast'] },
    { id: 'train',cat: 'vehicle', zh: '火车',   en: 'Train', feats: ['wheel', 'long', 'sound'] },
    { id: 'bike', cat: 'vehicle', zh: '自行车', en: 'Bike',  feats: ['wheel', 'handle', 'long'] },
    { id: 'ship', cat: 'vehicle', zh: '轮船',   en: 'Ship',  feats: ['water', 'long', 'white'] },

    { id: 'umbrella',  cat: 'thing', zh: '雨伞',   en: 'Umbrella',   feats: ['rain', 'handle', 'round'] },
    { id: 'toothbrush',cat: 'thing', zh: '牙刷',   en: 'Toothbrush', feats: ['long', 'brush', 'handle'] },
    { id: 'cup',       cat: 'thing', zh: '杯子',   en: 'Cup',        feats: ['drop', 'handle', 'round'] },
    { id: 'shoe',      cat: 'thing', zh: '鞋子',   en: 'Shoe',       feats: ['pair', 'foot', 'long'] },
    { id: 'ball',      cat: 'thing', zh: '皮球',   en: 'Ball',       feats: ['round', 'roll', 'bounce'] },
    { id: 'hat',       cat: 'thing', zh: '帽子',   en: 'Hat',        feats: ['head', 'round', 'sun'] }
  ];

  const CATS = {
    animal:  ['动物', 'animals'],
    food:    ['吃的', 'food'],
    vehicle: ['车和船', 'vehicles'],
    thing:   ['日用品', 'everyday things']
  };

  return { ICONS, ART, FEATS, ITEMS, CATS };
})();

// ===================== 游戏 =====================
window.LEGO_CARDS = (function () {
  const D = window.LEGO_CARDS_DATA;
  const I18N = window.LEGO_I18N;
  const isEn = () => I18N.lang === 'en';
  const L = (zh, en) => isEn() ? en : zh;
  const FX = () => window.LEGO_FX || {};
  const ROUND = 5;          // 一轮 5 题
  const OPTS = 3;           // 每题 3 个选项

  const byId = {};
  D.ITEMS.forEach(it => { byId[it.id] = it; });
  const name = (it) => isEn() ? it.en : it.zh;
  const featWord = (k) => D.FEATS[k] ? D.FEATS[k][isEn() ? 1 : 0] : k;
  const featLine = (it) => it.feats.map(featWord).join(isEn() ? ', ' : '，');

  let root = null;
  let st = null;            // { deck, qi, wrong, locked, q, done }
  let savedTabs = [];

  const $ = (id) => document.getElementById(id);
  const say = (s) => { try { FX().say(s); } catch (e) { /* 没声音也能玩 */ } };

  function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  const shared = (a, b) => a.feats.filter(f => b.feats.indexOf(f) >= 0).length;

  // 干扰项：同一类里挑，优先挑和正确答案相似（共用特征多）的 —— 飞机不会出现在苹果旁边
  function pickOptions(target) {
    const pool = D.ITEMS.filter(x => x.cat === target.cat && x.id !== target.id)
      .map(x => ({ x, s: shared(x, target) + (x.feats[0] === target.feats[0] ? 2 : 0) + Math.random() * 0.9 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, OPTS - 1)
      .map(o => o.x);
    return shuffle([target].concat(pool));
  }

  // ---------- 界面骨架 ----------
  function build() {
    root = document.createElement('div');
    root.id = 'cardsRoot';
    root.className = 'hidden';
    root.innerHTML =
      '<div class="cardsTop">' +
        '<div class="cardsDots" id="cardsDots"></div>' +
        '<button class="cardsExit" id="cardsExit"></button>' +
      '</div>' +
      '<div class="cardsBody" id="cardsBody"></div>';
    document.body.appendChild(root);
    $('cardsExit').onclick = close;
  }

  function open() {
    if (!root) build();
    savedTabs = [...document.querySelectorAll('.tab.active')].map(t => t.id);
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    const tab = $('tab-cards');
    if (tab) tab.classList.add('active');
    document.body.classList.add('cards');
    root.classList.remove('hidden');
    startRound();
  }

  function close() {
    if (root) root.classList.add('hidden');
    document.body.classList.remove('cards');
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    const restore = savedTabs.length ? savedTabs : ['tab-free'];
    for (const id of restore) { const el = $(id); if (el) el.classList.add('active'); }
    st = null;
  }

  function startRound() {
    const deck = shuffle(D.ITEMS).slice(0, ROUND).map(x => x.id);
    st = { deck, qi: 0, wrong: 0, locked: false, q: null, done: false };
    askNext();
  }

  function askNext() {
    if (st.qi >= ROUND) { return finish(); }
    const target = byId[st.deck[st.qi]];
    st.wrong = 0; st.locked = false;
    st.q = { target, options: pickOptions(target) };
    render();
    // 进题就把 3 条特征念一遍：3 岁不识字，念出来才是题目
    setTimeout(() => say(featLine(target) + (isEn() ? '. What is it?' : '，这是什么？')), 260);
  }

  function renderDots() {
    const el = $('cardsDots');
    el.innerHTML = '';
    for (let i = 0; i < ROUND; i++) {
      const d = document.createElement('div');
      d.className = 'cardsDot' + (i < st.qi ? ' past' : i === st.qi ? ' now' : '');
      el.appendChild(d);
    }
    $('cardsExit').textContent = L('关掉', 'Close');
  }

  function render() {
    renderDots();
    const q = st.q, t = q.target;
    const body = $('cardsBody');
    body.innerHTML =
      '<div class="cardsAsk">' + L('这是什么？', 'What is it?') + '</div>' +
      '<div class="cardsFeats" id="cardsFeats">' +
        t.feats.map(k =>
          '<div class="featCard" data-f="' + k + '">' +
            '<div class="featArt">' + D.ICONS[k] + '</div>' +
            '<div class="featWord">' + featWord(k) + '</div>' +
          '</div>').join('') +
      '</div>' +
      '<div class="cardsOpts" id="cardsOpts">' +
        q.options.map(it =>
          '<div class="optCard" data-id="' + it.id + '">' +
            '<div class="optArt">' + D.ART[it.id] + '</div>' +
            '<div class="optName">&nbsp;</div>' +
          '</div>').join('') +
      '</div>' +
      '<div class="cardsFoot" id="cardsFoot"></div>' +
      '<div class="cardsBtns"><button class="cardsReplay gray" id="cardsReplay">' +
        L('再听一遍', 'Say it again') + '</button></div>';

    document.querySelectorAll('#cardsFeats .featCard').forEach(el => {
      el.onclick = () => say(featWord(el.dataset.f));
    });
    document.querySelectorAll('#cardsOpts .optCard').forEach(el => {
      el.onclick = () => answer(el.dataset.id);
    });
    $('cardsReplay').onclick = () => {
      say(featLine(t) + (isEn() ? '. What is it?' : '，这是什么？'));
    };
  }

  function answer(id) {
    if (!st || st.locked) return;
    const t = st.q.target;
    const card = document.querySelector('#cardsOpts .optCard[data-id="' + id + '"]');
    if (id === t.id) {
      st.locked = true;
      card.classList.add('ok');
      document.querySelector('#cardsOpts .optCard[data-id="' + t.id + '"] .optName').textContent = name(t);
      try { FX().ding(); } catch (e) { }
      say(L('Bingo！是', 'Bingo! It is a ') + name(t));
      $('cardsFoot').textContent = L('答对了！', 'You got it!');
      setTimeout(next, 1150);
      return;
    }
    // 答错：噗一声，卡片抖一下；第二次错就直接教他
    st.wrong++;
    card.classList.add('no');
    try { FX().boop(); } catch (e) { }
    if (st.wrong < 2) {
      $('cardsFoot').textContent = L('再试试看～', 'Try again ~');
      say(L('再试试看', 'Try again'));
      setTimeout(() => card.classList.remove('no'), 700);
      return;
    }
    st.locked = true;
    const right = document.querySelector('#cardsOpts .optCard[data-id="' + t.id + '"]');
    right.classList.add('hint');
    right.querySelector('.optName').textContent = name(t);
    $('cardsFoot').textContent = L('是这个哦', 'This one!');
    say(L('是这个哦，', 'This one, ') + name(t));
    setTimeout(next, 1700);
  }

  function next() {
    st.qi++;
    if (st.qi >= ROUND) return finish();
    askNext();
  }

  function finish() {
    st.done = true;
    renderDots();
    try { FX().fanfare(); FX().confetti(); } catch (e) { }
    say(L('太棒了！你全玩完啦！', 'Awesome! You did it!'));
    $('cardsBody').innerHTML =
      '<div class="cardsDone">' +
        '<div class="cardsDoneStars">★★★</div>' +
        '<div class="cardsDoneTitle">' + L('太棒了！', 'Awesome!') + '</div>' +
        '<div class="cardsBtns">' +
          '<button id="cardsAgain">' + L('再来一轮', 'Play again') + '</button>' +
          '<button id="cardsQuit" class="gray">' + L('不玩了', 'Stop') + '</button>' +
        '</div>' +
      '</div>';
    $('cardsAgain').onclick = startRound;
    $('cardsQuit').onclick = close;
  }

  // 中 / EN 切换时由 main.js 调用
  function relanguage() {
    if (!root || root.classList.contains('hidden') || !st) return;
    if (st.done) finish(); else render();
  }

  return { open, close, relanguage };
})();

// ---------- 预览页用：把图标和物品图都摊开看（tools/cards-preview.html 里用） ----------
window.LEGO_CARDS_SHEET = function (which) {
  const D = window.LEGO_CARDS_DATA;
  return (which === 'icons' ? Object.keys(D.ICONS) : Object.keys(D.ART)).map(k =>
    '<figure><div class="art">' + (which === 'icons' ? D.ICONS : D.ART)[k] + '</div><figcaption>' +
    k + (which === 'icons' && D.FEATS[k] ? ' · ' + D.FEATS[k][0] : '') + '</figcaption></figure>').join('');
};
