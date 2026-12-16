// 中英双语：所有界面文字以中文为 key，这里给出英文；切到英文时按 key 翻译
window.LEGO_I18N = (function () {
  const KEY = 'lego-builder-lang';
  const EN = {
    // 标签页 / 面板
    '自由搭建': 'Free Build', '搭建模型': 'Build a Model', '宝宝模式': 'Toddler Mode', 
    '颜色': 'Colors', '尺寸': 'Size', '零件': 'Parts', '旋转 (R)': 'Rotate (R)', '撤销 (Ctrl+Z)': 'Undo (Ctrl+Z)',
    '示例：': 'Demo: ', '示例：小别墅 ▸': 'Demo: Little Villa ▸', '换一个模型': 'Other models', '保存': 'Save', '读取': 'Load', '清空': 'Clear',
    '操作说明': 'How to play',
    '鼠标移动 → 预览位置': 'Move mouse → preview position', '左键点击 → 放零件': 'Left click → place a part',
    '左键拖动 → 旋转视角': 'Left drag → orbit camera', '右键点击 → 删除': 'Right click → delete',
    '滚轮 → 缩放 · Shift+拖动 → 平移': 'Wheel → zoom · Shift+drag → pan', 'R → 斜面/滑梯/轨道转向': 'R → turn slopes / slides / tracks',
    '球 / 小车': 'Ball / Car', '：点一下放出来，会沿斜面滚动': ': click to drop one, it rolls down slopes',
    '：方向键 / WASD 驾驶，空格跳跃': ': steer with Arrows/WASD, Space to jump', '：能把积木砸飞，点「复原」恢复': ': knocks bricks flying; press Restore to rebuild',
    '炮弹': 'Cannon', '点任意积木发射炮弹砸飞它，点「复原」随时还原': 'Click any brick to blast it away! Click Restore anytime to rebuild',
    '↩ 复原': '↩ Restore', '已复原建筑': 'Build restored', '小车已出发！方向键/WASD 驾驶，空格跳跃': 'Car launched! Steer with Arrows/WASD, Space to jump',
    '连击 x': 'Combo x',
    '搭建规则': 'Rules', '1. 看"本步需要"的零件': '1. Look at the parts needed this step', '2. 点零件把它选中': '2. Click a part to select it',
    '3. 点闪烁的高亮位置放下': '3. Click a glowing slot to place it', '选错零件算一次失误': 'Wrong part = one mistake', '0 次失误 = ★★★': '0 mistakes = ★★★',
    '左键拖动 / 滚轮 → 视角': 'Left drag / wheel → camera', '块积木': 'pieces',
    '重新开始': 'Restart', '帮我放这一步': 'Auto-place this step', '预览成品': 'Preview result', '关闭预览': 'Hide preview', '退出': 'Exit',
    '选一个模型，按步骤搭出来': 'Pick a model and build it step by step', '取消': 'Cancel', '完成！': 'Done!', '再搭一个': 'Build another', '自由修改': 'Keep & edit',
    '🎨 宝宝填色': '🎨 Baby Coloring', '先点一个颜色，再点一样颜色的格子！': 'Pick a color, then tap a square of the same color!',
    '换一张画': 'Another picture', '选一张画来填颜色': 'Pick a picture to color', '太棒了！': 'Awesome!', '再来一次': 'Again', '下一张画': 'Next picture', '去自由玩': 'Free play', '确定': 'OK',
    // 触屏工具栏 / 提示
    '旋转': 'Rotate', '删除': 'Erase', '撤销': 'Undo',
    '单指拖动 → 转视角': 'One-finger drag → orbit camera', '双指捏合 → 缩放 · 双指拖动 → 平移': 'Pinch → zoom · two-finger drag → pan',
    '点一下 → 放零件': 'Tap → place a part', '「删除」打开后，点积木把它拿掉': 'With "Erase" on, tap a brick to remove it',
    '删除模式：点一下积木把它拿掉': 'Erase mode: tap a brick to remove it', '删除模式已关闭': 'Erase mode off',
    // 长按移动
    '已拿起积木，拖到新位置后松手': 'Brick picked up - drag it to a new spot and let go', '松手放到这里': 'Let go to place it here',
    '已移动': 'Moved', '这里放不下，已放回原处': 'No room here - put back where it was',
    '按住一块积木不松手': 'Press and hold a brick', '：拿起来移动，松手放下': ': pick it up and move it, let go to place',
    '按住一块积木约半秒': 'Press and hold a brick for about half a second',
    '回到积木': 'Back to bricks', '已回到积木': 'Back at the bricks', '找不到画面时，点「回到积木」': 'Lost the view? Tap "Back to bricks"',
    '🔊 音效': '🔊 Sound', '🔇 静音': '🔇 Muted', '音效已开启': 'Sound on', '音效已静音': 'Sound muted',
    '🔄 展示': '🔄 Spin', '⏸ 停止展示': '⏸ Stop spin', '已开启旋转展示': 'Turntable on', '已停止旋转展示': 'Turntable off',
    '拿起来移动，松手放下': 'to pick it up and move it, let go to place',
    // 颜色
    '红': 'Red', '橙': 'Orange', '黄': 'Yellow', '绿': 'Green', '蓝': 'Blue', '浅蓝': 'Light blue', '紫': 'Purple', '粉': 'Pink', '棕': 'Brown', '白': 'White',
    '黑': 'Black', '灰': 'Gray', '深灰': 'Dark gray', '米': 'Tan', '青柠': 'Lime', '深蓝': 'Navy', '深棕': 'Dark brown', '金黄': 'Golden', '深绿': 'Dark green',
    '奶白': 'Cream', '深红': 'Dark red', '草绿': 'Grass green', '浅黄': 'Light yellow', '银灰': 'Silver',
    // 零件
    '砖': 'Brick', '板': 'Plate', '光面板': 'Smooth tile', '圆弧斜面': 'Curved slope', '台阶': 'Steps', '窗户': 'Window', '门': 'Door', '梯子': 'Ladder', '小树': 'Tree', '小花': 'Flower', '小人': 'Minifigure',
    '跳板': 'Jumper plate', '圆锥': 'Cone', '栅栏': 'Fence', '百叶板': 'Grille tile', '旗子': 'Flag', '灌木': 'Bush', '交通锥': 'Traffic cone', '屋顶瓦': 'Roof tile', '圆光面板': 'Round tile', '把手板': 'Handle plate',
    '1x2 薄板，中间只有 1 个凸点：能卡在两个零件的中间位置上': 'A 1x2 plate with a single stud in the middle - it lets you attach parts half a stud over',
    '圆锥：固定 1x1，1 块砖高': 'Cone: fixed 1x1, one brick tall', '1x4 的矮栅栏，1 块砖高；按 R 转方向': 'A low 1x4 fence, one brick tall; press R to turn it',
    '1x2 光面板，表面有几条平行的条；按 R 旋转': 'A 1x2 smooth tile with parallel ridges; press R to rotate', '旗子：固定 1x1，4 块砖高；按 R 转方向，旗面朝箭头指的那边': 'Flag: fixed 1x1, four bricks tall; press R to turn it - the cloth points the way the arrow points',
    '灌木：固定 1x1 的绿色圆球': 'Bush: a fixed 1x1 green ball', '交通锥：固定 1x1，橙色锥体 + 白色条': 'Traffic cone: fixed 1x1, orange cone with a white band',
    '1x2 薄板，表面是弧形；按 R 旋转': 'A 1x2 plate with a rounded top; press R to rotate', '圆光面板：固定 1x1 的圆形薄片，中间有个孔': 'Round tile: a fixed 1x1 round plate with a hole in the middle',
    '1x2 光面板，顶上带一个把手；按 R 旋转': 'A 1x2 smooth tile with a handle on top; press R to rotate',
    '顶面圆滑的斜面，按 R 换朝向；适合做流线型的车头、屋顶': 'Slope with a rounded top; press R to turn it - good for streamlined fronts and roofs',
    '2x2 的两级台阶，按 R 换朝向（高的一边在箭头尾部）': '2x2 two-step stairs; press R to turn it',
    '固定 1 格宽、2 块砖高；按 R 转方向；白色窗框不跟随所选颜色': 'Fixed 1 stud wide, 2 bricks tall; press R to turn it; the white frame ignores the chosen colour',
    '固定 1 格宽、3 块砖高；按 R 转方向': 'Fixed 1 stud wide, 3 bricks tall; press R to turn it',
    '4 块砖高的梯子，按 R 转方向': 'A ladder 4 bricks tall; press R to turn it', '固定 2x2；棕色树干、绿色树冠': 'Fixed 2x2; brown trunk, green crown',
    '出球口': 'Ball Feeder', '弹跳板': 'Bumper', '多米诺': 'Domino', '终点靶': 'Target',
    '选中「球」再点它：朝箭头方向吐出一颗球（桌面也可按「放球」）': 'Select Ball, then tap it: it shoots a ball towards the arrow (or press Drop on desktop)',
    '球撞上会被用力弹开，放在弯道或尽头': 'Bounces a ball away hard — use it at corners and dead ends',
    '被球撞倒会推倒下一张；按 R 让牌面正对球来的方向': 'Falls when hit and knocks over the next one; press R to face it towards the ball',
    '球滚到靶心就算命中：放彩带并计数': 'A ball rolling onto it scores: confetti and a counter',
    '点底板放出来，会往下滚；选中球再点「出球口」= 从它那里发射': 'Click the board to drop one, it rolls downhill; with Ball selected, click a Ball Feeder to launch from it',
    '▶ 放球': '▶ Drop', '放球': 'Drop', '先放一个「出球口」零件，再让弹珠从它这里出发': 'Place a Ball Feeder first — marbles start from it',
    '弹珠出发！': 'Marble away!', '命中终点！': 'Bullseye! ', '累计 ': 'Total hits: ', ' 次': '',
    // 弹珠闯关
    '弹珠闯关': 'Marble Quest', '选一关：用面板上的零件，把弹珠送进终点靶': 'Pick a level: use the listed parts to get the marble into the target',
    '（已通关 ': ' (cleared ', '三星标准 ': '3-star par: ', ' 块': ' pcs', ' · 你最少用了 ': ' · your best: ', ' 块（三星标准 ': ' pcs (par ',
    '重来': 'Restart', '提示': 'Hint', '▶ 放球': '▶ Drop', '下一关 ▸': 'Next level ▸', '再玩一次': 'Play again',
    '第 ': 'Level ', ' 关「': ' “', '」：看目标，动手搭': '”: read the goal and build', '」· 用了 ': '” · used ',
    '过关！': 'Level clear!', '过关！完美！': 'Level clear! Perfect!', ' 块）· 用时 ': ' pcs) · time ', ' · 用过提示': ' · hint used',
    '已用 ': 'Used ', ' 块 · 三星标准 ': ' pcs · 3-star par ', ' 块 · 用过提示': ' pcs · hint used',
    '这一关只能用面板上列出的零件': 'Only the listed parts can be used in this level', '这一块是关卡摆好的，不能拆': 'This piece was placed by the level and cannot be removed',
    '这一块是关卡摆好的，不能拿走': 'This piece was placed by the level and cannot be picked up',
    '参考解的零件已经都在底板上了': 'Every reference piece is already on the board', '提示：帮你放了一块 ': 'Hint: placed one ', '进入关卡会清空底板上的积木，继续？': 'Entering a level clears the board, continue?',
    '闯关规则': 'Level rules', '面板列出的零件才能用': 'Only the parts listed on the left', '带锁的零件不能拆不能挪': 'Locked pieces cannot be moved or removed',
    '摆好轨道后按「放球」': 'Build the run, then press Drop', '球命中终点靶 = 过关': 'Marble in the target = clear',
    '用满三星标准的块数 = ★★★': 'Stay within the par to earn ★★★', '用「提示」最多拿两星': 'Using a hint caps the level at 2 stars',
    'R 转方向 · Ctrl+Z 撤销': 'R to turn · Ctrl+Z to undo', '）': ')',
    '齿轮': 'Gear', '会自己慢慢转的齿轮：做风车、钟表、机械装饰': 'A gear that turns by itself — windmills, clocks, machinery',
    '按住一块积木约半秒 → 拿起来移动，松手放下': 'Hold a brick for about half a second to pick it up, then let go to place it',
    '按住积木不松手': 'Press and hold a brick',
    '重做 (Ctrl+Y)': 'Redo (Ctrl+Y)', '涂色 (P)': 'Paint (P)', '涂色': 'Paint', '重做': 'Redo',
    '没有可重做的操作': 'Nothing to redo',
    '涂色模式：点一块积木，换成当前颜色': 'Paint mode: tap a brick to recolour it',
    '涂色模式已关闭': 'Paint mode off',
    '这个零件有自己的配色，不能涂色': 'This part has its own colours',
    '这块已经是这个颜色了': 'That brick is already this colour',
    '按步骤模式下不能涂色': 'No painting in guided mode',
    '🎯 高度挑战': '🎯 Tower challenge', '📷 保存图片': '📷 Save picture',
    '最高 ': 'Height ', ' 层': ' plates', ' 层高。开始？': ' plates tall. Start?', ' 层 · 现在 ': ' plates · now ',
    ' 层 · ': ' plates · ', ' 秒': 's', '挑战完成 ': 'Challenge done in ', ' 新纪录！': ' — new record!',
    '先回到自由模式再挑战': 'Switch to free mode first', '开始！搭到 ': 'Go! Build to ',
    '高度挑战：清空底板，从零搭到 ': 'Tower challenge: clear the baseplate and build to ',
    '已保存图片': 'Picture saved', '已打开图片，长按保存到相册': 'Picture opened — long-press to save it',
    '固定 1x1 的小花': 'A fixed 1x1 flower', '4 块砖高的小人，按 R 转方向': 'A minifigure 4 bricks tall; press R to turn it', '车轮': 'Wheel', '立着的车轮：黑色轮胎 + 灰色轮毂；按 R 换朝向，让轮子对准要滚的方向': 'An upright wheel: black tyre on a grey hub; press R to turn it to face the direction of travel', '表面没有凸点的薄板，做地板、桌面、屋顶': 'Smooth plate without studs - for floors, tabletops and roofs', '斜面': 'Slope', '格架': 'Lattice', '滑梯': 'Slide', '轨道': 'Track', '拱门': 'Arch', '圆砖': 'Round brick', '圆板': 'Round plate', '球': 'Ball', '小车': 'Car',
    '点底板放下': 'Click the baseplate to place', '薄板，砖的三分之一厚': 'Thin plate, 1/3 of a brick',
    '铁艺格架梁：做塔架、铁桥，按 R 换方向': 'Iron lattice beam for towers and bridges; press R to turn it', '按 R 或"转向"换方向，箭头=往下斜的那边': 'Press R or "Turn" to change direction; the arrow points downhill',
    '小球/小车会顺着滑下去': 'Balls and cars roll down it', '铺在地上，上面放火车': 'Lay on the ground, put a train on top', '下面有洞可以穿过': 'Has a tunnel you can pass through',
    '圆砖：固定 1x1': 'Round brick: fixed 1x1', '圆板：固定 1x1 薄片': 'Round plate: fixed 1x1',
    '点底板放出来，会往下滚': 'Click the baseplate to drop it; it rolls downhill', '点一下放出来，会沿斜面滑': 'Click to drop it; it slides down slopes',
    '转向 ': 'Turn ', '— 不用转 —': '— no turning —', '朝向 ': 'Facing ', '已旋转 90°': 'Rotated 90°', '已旋转回原方向': 'Rotated back',
    // 提示
    '点击放下': 'Click to drop a ', '，它会沿斜面滑下去': ' — it slides down slopes',
    '❌ 这里放不下（重叠或越界）': '❌ Cannot place here (overlap or out of bounds)', '⚠ 这块底下是空的，会悬空': '⚠ Nothing underneath, it would float',
    '✔ 点击放下 ': '✔ Click to place ', '这里需要 ': 'This slot needs ', '，点上方零件选中它': ' — pick that part above',
    '请把零件放到闪烁的高亮位置上': 'Place the part on a glowing slot', '❌ 选错零件了！这里是 ': '❌ Wrong part! This slot needs ', '✔ 放好了！': '✔ Placed!',
    '✅ 第 ': '✅ Step ', ' 步完成！': ' done!', '按步骤模式下不能删除，可用撤销': 'No deleting in step mode; use Undo instead', '没有可撤销的操作': 'Nothing to undo',
    '第 ': 'Step ', ' 步': '', '   失误 ': '   Misses ', '总进度 ': 'Progress ', ' 块': ' pcs', '点零件，再点高亮位置': 'Pick a part, then click a glowing slot',
    ' 搭好了！': ' is done!', '用时 ': 'Time ', '，失误 ': ', misses ', ' 次': '', '，用了"帮我放"': ', used Auto-place', '，完美！': ', perfect!', '，再来一次拿三星？': ', try again for 3 stars?',
    ' · 难度 ': ' · Level ', ' 块 · ': ' pcs · ', ' 步</div>': ' steps</div>', '最佳 ': 'Best ', '还没搭过': 'Not built yet',
    '开始搭模型会清空底板上的积木，继续？': 'Building a model clears the baseplate. Continue?',
    '已保存 ': 'Saved ', ' 块零件': ' parts', '保存失败': 'Failed to save', '没有存档': 'No saved build', '已读取 ': 'Loaded ', '存档格式无效': 'Invalid save data', '存档读取失败': 'Failed to load save', '已经是空的': 'Already empty', '确定清空所有零件？': 'Clear all parts?', '已清空': 'Cleared',
    '示例「': 'Demo "', '」已加载（': '" loaded (', ' 块），再点一下换一个': ' pcs). Click again for another one',
    '稍等，正在进入下一步…': 'One moment, next step…',
    '宝宝模式会清空底板上的积木，继续？': 'Toddler mode clears the baseplate. Continue?',
    '现在点一个': 'Now tap a ', '的格子！': ' square!', '先点上面一个颜色，再点格子～': 'Pick a color above first, then tap a square',
    '颜色不对哦，找一找': 'Not this color — look for ', '～': ' ~', '真棒！还剩 ': 'Great! ', '真棒': 'Great job', '太棒了！你填完啦！': 'Awesome! You finished it!', '全部填完啦！': 'All done!',
    // 分类
    '动物': 'Animals', '自然': 'Nature', '交通': 'Vehicles', '游乐': 'Playground', '建筑': 'Buildings', '科幻': 'Sci-Fi', '地标': 'Landmarks',
    '基础': 'Basics', '斜面件': 'Slopes', '结构件': 'Structure', '能玩': 'Play', '成品件': 'Decor',
    // 语音
    '先点一个颜色，再点一样颜色的格子': 'Pick a color, then tap a square of the same color',
  };
  const MODEL_EN = { marble: 'Marble Run', duck: 'Rubber Duck', dog: 'Shiba Dog', tree: 'Tree & Garden', car: 'Little Car', rocket: 'Rocket', playground: 'Slide Playground', station: 'Train Station', villa: 'Little Villa', castle: 'Castle', sailboat: 'Sailboat', airplane: 'Airplane', train: 'Steam Train', trex: 'T-Rex', carousel: 'Carousel', lighthouse: 'Lighthouse', helicopter: 'Helicopter', firetruck: 'Fire Truck', pyramid: 'Pyramid', robot: 'Robot', windmill: 'Windmill', eiffel: 'Eiffel Tower', pearl: 'Oriental Pearl Tower', opera: 'Sydney Opera House', bigben: 'Big Ben' };
  const PIC_EN = { '爱心': 'Heart', '小星星': 'Star', '小黄鸭': 'Duck', '小汽车': 'Car', '蝴蝶': 'Butterfly', '小花': 'Flower', '小鱼': 'Fish', '小房子': 'House', '笑脸': 'Smiley', '小树': 'Tree', '西瓜': 'Watermelon', '彩虹': 'Rainbow' };

  let lang = 'zh';
  try { lang = localStorage.getItem(KEY) || 'zh'; } catch (e) { /* ignore */ }
  const orig = new WeakMap();     // 文本节点 -> 原始中文
  const tr = (s) => (lang === 'en' && s && EN[s] !== undefined) ? EN[s] : s;
  const modelEn = (id) => MODEL_EN[id] || id;
  const picEn = (name) => PIC_EN[name] || name;

  // 把页面里所有中文文本节点翻成当前语言（动态文本由 main.js 自己用 tr 生成）
  function applyDom(root) {
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) {
      if (!n.parentNode || /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) || n.parentNode.closest('.lang-toggle')) continue;
      if (!orig.has(n)) orig.set(n, n.nodeValue);
      const o = orig.get(n);
      if (lang !== 'en') { n.nodeValue = o; continue; }
      const trimmed = o.trim();
      if (EN[trimmed] !== undefined) n.nodeValue = o.replace(trimmed, EN[trimmed]);   // 整句先匹配
      else n.nodeValue = o.split(/(\s+)/).map(part => EN[part] !== undefined ? EN[part] : part).join('');  // 再按词匹配
    }
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title = lang === 'en' ? 'LEGO Builder Workshop' : '乐高积木 搭建工坊';
  }
  function setLang(l) {
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    applyDom();
  }
  return { get lang() { return lang; }, tr, setLang, applyDom, modelEn, picEn };
})();
