// 乐高搭建工坊 —— 3D 积木沙盒 + 分步搭建模型 + 会滚动的小球/小车
// 坐标：1 单位 = 1 个凸点(stud)间距；y 以"板"(plate)计，1 块标准砖 = 3 板高。
(function () {
  const PLATE_H = 0.4;
  const GAP = 0.06;
  const GRID = 32;
  const HALF = GRID / 2;
  const MAX_Y = 126;   // 上限提高以容纳埃菲尔铁塔这类高塔（旧模型 121 板）
  const STEP_MAX = 14;          // 分步时每步最多多少块（单层超了也不拆）
  const GRAVITY = 22;           // 小球/小车重力（世界单位/秒²）

  const COLORS = [
    { name: '红', hex: 0xc4281b }, { name: '橙', hex: 0xd67923 }, { name: '黄', hex: 0xf5cd2f },
    { name: '绿', hex: 0x237841 }, { name: '蓝', hex: 0x0d69ab }, { name: '浅蓝', hex: 0x6fb7e0 },
    { name: '紫', hex: 0x8d5ba6 }, { name: '粉', hex: 0xf08ebc }, { name: '棕', hex: 0x7b5a2d },
    { name: '白', hex: 0xf4f4f4 }, { name: '黑', hex: 0x1b1b1b }, { name: '灰', hex: 0x9ba19d },
    { name: '深灰', hex: 0x5b6770 }, { name: '米', hex: 0xdec69c }, { name: '青柠', hex: 0xa5ca18 },
    { name: '深蓝', hex: 0x1e3a5f },
    { name: '深棕', hex: 0x5c3a21 }, { name: '金黄', hex: 0xf2a900 }, { name: '深绿', hex: 0x184632 },
    { name: '奶白', hex: 0xf6d7b0 }, { name: '深红', hex: 0x7b2e2e }, { name: '草绿', hex: 0x4b9f4a },
    { name: '浅黄', hex: 0xfbe89a }, { name: '银灰', hex: 0xcfd4d6 },
  ];
  // 零件尺寸（w × d，短边在前）。UNIQUE 是不重复的规格；最后 3 项是 [2,4]/[1,2]/[1,4] 转了 90° 的摆法，
  // 只对"方向有意义"的零件（斜面/滑梯/轨道/拱门）才是另一种零件 —— 砖和板会自己按朝向旋转，用不到它们
  const SIZES_UNIQUE = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [2, 10], [3, 3],
    [4, 4], [4, 6], [4, 8], [4, 10], [6, 6], [6, 8], [8, 8]];
  const SIZES = [...SIZES_UNIQUE, [4, 2], [2, 1], [4, 1]];
  const sizeIdxOf = (w, d) => {
    const i = SIZES.findIndex(([sw, sd]) => sw === w && sd === d);
    return i >= 0 ? i : 0;
  };
  // 零件种类：dirs=2 左右翻转，dirs=4 四个朝向；fixed 固定尺寸；minLen 长边至少几格；dyn 是会动的东西
  const SHAPES = [
    { id: 'brick', name: '砖', h: 3, dirs: 2, cat: '基础' },
    { id: 'plate', name: '板', h: 1, dirs: 2, cat: '基础' },
    { id: 'tile', name: '光面板', h: 1, dirs: 2, cat: '基础' },     // 表面没有凸点的薄板
    { id: 'slope', name: '斜面', h: 3, dirs: 4, cat: '斜面件' },
    { id: 'lattice', name: '格架', h: 3, dirs: 4, minLen: 2, size: sizeIdxOf(4, 1), cat: '结构件' },   // 铁艺梁：上下横杆 + 每格一个 X，做塔架、桥梁
    { id: 'slide', name: '滑梯', h: 3, dirs: 4, minLen: 2, size: sizeIdxOf(4, 2), cat: '能玩' },      // 默认 4x2
    { id: 'track', name: '轨道', h: 1, dirs: 4, minLen: 2, size: sizeIdxOf(4, 1), cat: '能玩' },
    { id: 'arch', name: '拱门', h: 3, dirs: 4, minLen: 2, size: sizeIdxOf(2, 1), cat: '结构件' },
    { id: 'round', name: '圆砖', h: 3, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '基础' },
    { id: 'roundplate', name: '圆板', h: 1, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '基础' },
    { id: 'wheel', name: '车轮', h: 5, dirs: 4, fixed: true, size: sizeIdxOf(1, 2), cat: '结构件' },   // 立着的车轮：黑色轮胎 + 灰色轮毂，2x1 占地、2 格高
    // ---- 仿乐高的基础零件（真实乐高套装里常见的装饰/结构件）----
    { id: 'jumper', name: '跳板', h: 1, dirs: 2, fixed: true, size: sizeIdxOf(1, 2), cat: '基础' },   // 1x2 薄板，中间只有 1 个凸点：能在半格位置上接零件
    { id: 'cone', name: '圆锥', h: 3, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' },   // 1x1 圆锥：底是圆柱、顶上收成尖
    { id: 'fence', name: '栅栏', h: 3, dirs: 4, fixed: true, size: sizeIdxOf(4, 1), cat: '结构件' },  // 1x4 矮栅栏：两根立柱 + 两条横杆 + 中间竖条
    { id: 'grille', name: '百叶板', h: 1, dirs: 2, fixed: true, size: sizeIdxOf(1, 2), cat: '结构件' }, // 1x2 光面板，表面有几条平行的条
    { id: 'flag', name: '旗子', h: 12, dirs: 4, fixed: true, size: sizeIdxOf(1, 1), cat: '结构件' },  // 1x1：细杆 + 一面旗，4 块砖高
    { id: 'bush', name: '灌木', h: 3, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' },   // 1x1 的绿色圆球
    { id: 'trafficcone', name: '交通锥', h: 3, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' }, // 1x1 橙色锥体 + 白色条
    { id: 'rooftile', name: '屋顶瓦', h: 1, dirs: 2, fixed: true, size: sizeIdxOf(1, 2), cat: '斜面件' }, // 1x2 薄板，表面是半个圆柱（弧形）
    { id: 'roundtile', name: '圆光面板', h: 1, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '基础' }, // 1x1 带孔的圆光面板
    { id: 'handle', name: '把手板', h: 1, dirs: 2, fixed: true, size: sizeIdxOf(1, 2), cat: '结构件' }, // 1x2 带把手的光面板
    // ---- 仿乐高的成品零件（固定尺寸；窗户/门/小树/小花/小人是多颜色的，不跟随所选颜色）----
    { id: 'curved', name: '圆弧斜面', h: 3, dirs: 4, minLen: 1, size: sizeIdxOf(2, 4), cat: '斜面件' }, // 顶面是弧形的斜面，做流线型的车头、屋顶
    { id: 'stairs', name: '台阶', h: 6, dirs: 4, fixed: true, size: sizeIdxOf(2, 2), cat: '斜面件' }, // 2 级台阶，2x2
    { id: 'window', name: '窗户', h: 6, dirs: 4, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' }, // 1 格宽 2 块砖高，带浅蓝色玻璃
    { id: 'door', name: '门', h: 9, dirs: 4, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' },     // 1 格宽 3 块砖高，门框 + 棕色门板 + 上方玻璃
    { id: 'ladder', name: '梯子', h: 12, dirs: 4, fixed: true, size: sizeIdxOf(1, 1), cat: '结构件' }, // 4 块砖高
    { id: 'tree', name: '小树', h: 9, dirs: 1, fixed: true, size: sizeIdxOf(2, 2), cat: '成品件' },   // 2x2，棕色树干 + 绿色树冠
    { id: 'flower', name: '小花', h: 3, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' },
    { id: 'minifig', name: '小人', h: 12, dirs: 4, fixed: true, size: sizeIdxOf(1, 1), cat: '成品件' }, // 4 块砖高
    // ---- 弹珠机关：出球口 → 斜坡/弹跳板 → 多米诺 → 终点靶 ----
    { id: 'feeder', name: '出球口', h: 3, dirs: 4, fixed: true, size: sizeIdxOf(2, 2), cat: '能玩' },   // 2x2：朝箭头方向吐出一颗球
    { id: 'bumper', name: '弹跳板', h: 3, dirs: 1, fixed: true, size: sizeIdxOf(1, 1), cat: '能玩' },  // 1x1：球撞上会被用力弹开
    { id: 'domino', name: '多米诺', h: 6, dirs: 4, fixed: true, size: sizeIdxOf(1, 1), cat: '能玩' },  // 1x1：2 块砖高的薄片，被撞倒会推倒下一张
    { id: 'target', name: '终点靶', h: 1, dirs: 1, fixed: true, size: sizeIdxOf(2, 2), cat: '能玩' },  // 2x2：球滚到靶心就算命中
    { id: 'ball', name: '球', dyn: true, cat: '能玩' },
    { id: 'gear', name: '齿轮', h: 1, dirs: 1, size: 0, cat: '能玩' },        // 会自己慢慢转的装饰件
    { id: 'car', name: '小车', dyn: true, cat: '能玩' },
    { id: 'cannon', name: '炮弹', dyn: true, cat: '能玩' },
  ];
  const DIR_ARROW = ['↘', '↙', '↖', '↗'];    // 从默认视角看，+x 在右下、+z 在左下
  const SAVE_KEY = 'lego-builder-save';
  const AUTO_KEY = 'lego-builder-auto';
  const PROGRESS_KEY = 'lego-builder-progress';
  const MODELS = window.LEGO_MODELS;
  const LEVELS = window.LEGO_LEVELS || [];
  const LEVELS_KEY = 'lego.levels.v1';
  const I18N = window.LEGO_I18N;
  const T = (s) => I18N.tr(s);                                    // 界面文字翻译（中文为 key）
  const colorName = (ci) => T(COLORS[ci].name);
  const shapeName = (sh) => T(sh.name);
  const modelName = (m) => (I18N.lang === 'en' ? I18N.modelEn(m.id) : m.name);
  const modelCat = (m) => T(m.cat);
  const picName = (p) => (I18N.lang === 'en' ? I18N.picEn(p.name) : p.name);

  const $ = (id) => document.getElementById(id);
  const key = (x, y, z) => x + ',' + y + ',' + z;
  const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const hexCss = (hex) => '#' + hex.toString(16).padStart(6, '0');
  // 零件种类 id：没写 shape 的按厚度区分砖/板；圆件按厚度区分圆砖/圆板
  const SPAN_SHAPES = new Set(['lattice', 'arch', 'track', 'slide', 'plate', 'tile']);   // 可以两头搭柱子的"梁"
  const pieceId = (b) => b.shape ? (b.shape === 'round' && b.h === 1 ? 'roundplate' : b.shape) : (b.h === 1 ? 'plate' : 'brick');
  const shapeOf = (b) => SHAPES.find(s => s.id === pieceId(b));

  // ---------- 状态 ----------
  const state = {
    bricks: [],          // {x, y, z, w, d, h, ci, color, shape?, dir?}
    cells: new Map(),    // "x,y,z" -> 砖的序号
    cols: new Map(),     // "x,z" -> Set<y>，这一列被占用的高度，物理查询用
    colorIdx: 4,
    sizeIdx: sizeIdxOf(2, 4), // 2x4
    shapeIdx: 0,         // 砖
    dir: 0,
    undo: [],
    redo: [],            // 撤销的反向栈：撤销后还能重做回去
  };
  let mode = 'free';     // 'free' | 'guided'
  let guided = null;
  let baby = null;       // 宝宝模式的状态
  let level = null;      // 闯关模式：{ def, idx, solved, t0, hintUsed, elapsed }
  let delMode = false;   // 触屏「删除」开关（代替鼠标右键删除）
  let paintMode = false; // 涂色模式：点一块已有积木，把它改成当前选中的颜色

  function cellsOf(b) {
    const out = [];
    for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) for (let k = 0; k < b.h; k++)
      out.push([b.x + i, b.y + k, b.z + j]);
    return out;
  }
  function canPlace(b) {
    if (b.x < -HALF || b.z < -HALF || b.x + b.w > HALF || b.z + b.d > HALF) return false;
    if (b.y < 0 || b.y + b.h > MAX_Y) return false;
    return cellsOf(b).every(([x, y, z]) => !state.cells.has(key(x, y, z)));
  }
  function rebuildCells() {
    state.cells.clear();
    state.cols.clear();
    state.bricks.forEach((b, i) => {
      for (const [x, y, z] of cellsOf(b)) {
        state.cells.set(key(x, y, z), i);
        noteCol(x, y, z);
      }
    });
  }
  // 记一列的占用高度（统一用 Set 维护，避免 rebuildCells 后再 addBrick 时方法缺失）
  function noteCol(x, y, z) {
    const ck = x + ',' + z;
    if (!state.cols.has(ck)) state.cols.set(ck, new Set());
    state.cols.get(ck).add(y);
  }
  function addBrick(b, undoExtra) {
    state.bricks.push(b);
    cellsOf(b).forEach(([x, y, z]) => { state.cells.set(key(x, y, z), state.bricks.length - 1); noteCol(x, y, z); });
    state.undo.push(Object.assign({ type: 'add', brick: b }, undoExtra));
    state.redo.length = 0;                 // 有新操作就把"重做"作废
  }
  function clearAnim() {
    clearGroup(animGroup);
    animating.length = 0;
    animatingSet.clear();
  }
  let preBlastBricks = null;
  function syncRestoreBtn() {
    const b = $('btn-restore');
    if (b) b.classList.toggle('hidden', !preBlastBricks);
  }
  function setBricks(bricks, keepSnapshot) {
    state.bricks = bricks;
    state.undo = [];
    state.redo = [];
    challenge = null;
    if ($('challengeBar')) $('challengeBar').classList.add('hidden');
    if (!keepSnapshot) { preBlastBricks = null; syncRestoreBtn(); }
    clearAnim();
    rebuildCells();
    syncBrickMeshes();
    clearEntities();
  }
  const modelBricks = (m) => m.bricks.map(b => Object.assign({}, b, { color: COLORS[b.ci].hex }));

  // ---------- 场景 ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));   // 手机上 2x 太吃填充率，1.75 肉眼几乎看不出差别
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  if ('SRGBColorSpace' in THREE) renderer.outputColorSpace = THREE.SRGBColorSpace;
  // 柔和阴影(PCFSoft)的着色器在手机上很贵：实测 12.7 → 22.7 fps（同一模型，只换算法）。
  // 触屏设备用普通 PCF，桌面保留 PCFSoft。
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 || innerWidth < 900;
  renderer.shadowMap.type = coarsePointer ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcde7fa);
  scene.fog = new THREE.Fog(0xdbeeff, 78, 175);

  // 摄影棚高光环境贴图：暗调环境底 + 亮灯板，保留高光反射同时防止白色积木过曝发糊
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x6e849c);
    const addPanel = (w, h, x, y, z, rx, ry, col) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); envScene.add(m);
    };
    addPanel(26, 26, 0, 22, 0, Math.PI / 2, 0, 0xd9e6f2);
    addPanel(20, 14, 22, 12, 12, 0, -Math.PI / 3, 0xfff0d4);
    addPanel(20, 12, -22, 8, -10, 0, Math.PI / 2.4, 0x9ec8f2);
    addPanel(40, 40, 0, -14, 0, -Math.PI / 2, 0, 0x9e886c);
    addPanel(5, 30, 12, 24, 8, 0, -Math.PI / 3.4, 0xffffff);      // 灯带：一条细长柔光箱
    addPanel(4, 22, -14, 20, 10, 0, Math.PI / 3.2, 0xfff7ea);     // 侧后方补一条暖光
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    pmrem.dispose();
  } catch (e) { /* 忽略环境贴图失败 */ }

  // 柔和天空穹顶渐变
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#6cb4ee'); g.addColorStop(0.45, '#b6e0ff'); g.addColorStop(0.55, '#e8f3f8'); g.addColorStop(1, '#ede4d5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 128);
    const skyTex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(260, 24, 14),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    scene.add(skyDome);
  }

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
  // 竖屏（手机）时水平视野只有竖屏比例那么宽，同样距离下模型会被左右裁掉。
  // 这里不把镜头拉远（远了会被雾遮住），而是按比例加大竖直视角，保住水平视野。
  function fitFov() {
    const a = camera.aspect;
    camera.fov = a >= 1 ? 50 : Math.min(95, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(25)) / Math.pow(a, 0.85))));
    camera.updateProjectionMatrix();
  }
  fitFov();
  // 竖屏时底板近端两角快贴到屏幕边了，初始镜头稍微拉远一点
  const FREE_R = camera.aspect < 1 ? 34 : 33;
  const cam = { theta: Math.PI / 4, phi: Math.PI / 3.6, r: FREE_R, target: new THREE.Vector3(0, 6, 0) };
  const UP = new THREE.Vector3(0, 1, 0);
  // 桌面端左侧栏挡着画面左边：把镜头注视点沿屏幕向左平移一点，模型就落在可见区域正中
  function viewShift() {
    if (window.innerWidth <= 860 || mode === 'baby') return 0;
    if (mode === 'guided' || (mode === 'level' && level && level.solved === false && window.innerWidth < 1100)) return 0;
    const panel = document.getElementById('left');
    if (!panel) return 0;
    const w = panel.getBoundingClientRect().width;
    return Math.min(w, 300) * 0.42;
  }
  function updateCamera() {
    cam.phi = Math.max(0.12, Math.min(Math.PI / 2 - 0.03, cam.phi));
    cam.r = Math.max(1.5, Math.min(100, cam.r));   // 最近能拉到贴着零件看
    // 注视点最多到底板中部为止：平移/缩放时底板中心不会被带出画面，变成一片空白
    // （想看底板边缘时通常已经放大了，这个范围足够；找不到画面时点「回到积木」）
    const TRAVEL = HALF - 6;
    cam.target.x = Math.max(-TRAVEL, Math.min(TRAVEL, cam.target.x));
    cam.target.z = Math.max(-TRAVEL, Math.min(TRAVEL, cam.target.z));
    cam.target.y = Math.max(0, Math.min(200, cam.target.y));   // 注视点可以升到塔顶、降到地面，但不会钻到地面以下
    const sp = Math.sin(cam.phi);
    camera.position.set(
      cam.target.x + cam.r * sp * Math.sin(cam.theta),
      cam.target.y + cam.r * Math.cos(cam.phi),
      cam.target.z + cam.r * sp * Math.cos(cam.theta));
    camera.lookAt(cam.target);
    camera.updateMatrixWorld(true);
    const shiftPx = viewShift();
    if (shiftPx > 0) {
      // 沿屏幕水平方向平移相机（不改 cam.target，下一帧不会累积偏移）：主体右移约半个侧栏宽
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const worldPerPx = (2 * cam.r * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / window.innerHeight;
      const off = right.multiplyScalar(-shiftPx * worldPerPx);
      camera.position.add(off);
      camera.lookAt(new THREE.Vector3().copy(cam.target).add(off));
      camera.updateMatrixWorld(true);
    }
  }
  function frameFree() { cam.theta = Math.PI / 4; cam.phi = Math.PI / 3.6; cam.r = FREE_R; cam.target.set(0, 6, 0); updateCamera(); }
  function frameBricks(bricks, tight) {
    const xs = bricks.map(b => [b.x, b.x + b.w]), zs = bricks.map(b => [b.z, b.z + b.d]);
    const maxY = Math.max(...bricks.map(b => (b.y + b.h) * PLATE_H));
    const w = Math.max(...xs.map(v => v[1])) - Math.min(...xs.map(v => v[0]));
    const d = Math.max(...zs.map(v => v[1])) - Math.min(...zs.map(v => v[0]));
    cam.theta = Math.PI / 4;
    if (tight) {                                               // 关卡：按「固定件 + 参考解」的范围紧凑取景，对准备件重心
      const cx = (Math.min(...xs.map(v => v[0])) + Math.max(...xs.map(v => v[1]))) / 2;
      const cz = (Math.min(...zs.map(v => v[0])) + Math.max(...zs.map(v => v[1]))) / 2;
      cam.phi = Math.PI / 3.45;
      cam.target.set(cx, maxY * 0.42 + 0.5, cz);
      cam.r = Math.max(w, d) * 0.62 + maxY * 0.8 + 3.0;
      updateCamera();
      return;
    }
    if (maxY > 12) {                                          // 高塔类：角度只比平常稍微低一点（侧视看不清零件），整座塔都在画面里
      cam.phi = Math.PI / 3.25;
      cam.target.set(0, maxY * 0.84, 0);
      cam.r = Math.max(w, d) * 0.9 + maxY * 1.15 + 4;
    } else {
      cam.phi = Math.PI / 3.6;
      // 顶部有步骤面板挡着，所以把视点抬高、让模型落在画面下半部分
      cam.target.set(0, maxY * 0.9 + 2.5, 0);
      cam.r = Math.max(w, d) * 1.15 + maxY * 1.2 + 8;
    }
    updateCamera();
  }
  updateCamera();

  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x9c8b75, 0.42));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.15);
  sun.position.set(25, 45, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 2.4;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 140 });
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  const fillLight = new THREE.DirectionalLight(0x9ec6f5, 0.28);
  fillLight.position.set(-24, 20, -18);
  scene.add(fillLight);

  // 浅木纹桌面背景：衬托绿色乐高底板与塑料反光
  const woodTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e5cfad'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(176, 134, 88, 0.08)' : 'rgba(255, 246, 232, 0.08)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = 'rgba(165, 122, 74, 0.07)';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      const yy = (i * 19) % 256;
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(85, yy + (i % 2 ? 4 : -4), 170, yy + (i % 2 ? -4 : 4), 256, yy);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(32, 32);
    t.anisotropy = 4;
    if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, metalness: 0.0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.32;
  ground.receiveShadow = true;
  scene.add(ground);

  const plateMat = new THREE.MeshPhysicalMaterial({ color: 0x2a7d47, roughness: 0.26, metalness: 0.0, clearcoat: 0.5, clearcoatRoughness: 0.18, envMapIntensity: 0.9 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(GRID, 0.3, GRID), plateMat);
  plate.position.y = -0.15;
  plate.receiveShadow = true;
  scene.add(plate);
  const plateRim = new THREE.Mesh(
    new THREE.BoxGeometry(GRID + 0.32, 0.24, GRID + 0.32),
    new THREE.MeshStandardMaterial({ color: 0x17562d, roughness: 0.45 })
  );
  plateRim.position.y = -0.19;
  plateRim.receiveShadow = true;
  scene.add(plateRim);

  const studGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.30, -0.09), new THREE.Vector2(0.30, 0.055),
    new THREE.Vector2(0.255, 0.09), new THREE.Vector2(0.0, 0.09)
  ], 16);
  const plateStuds = new THREE.InstancedMesh(studGeo, plateMat, GRID * GRID);
  {
    const m = new THREE.Matrix4();
    let i = 0;
    for (let x = -HALF; x < HALF; x++) for (let z = -HALF; z < HALF; z++) {
      m.makeTranslation(x + 0.5, 0.09, z + 0.5);
      plateStuds.setMatrixAt(i++, m);
    }
  }
  plateStuds.receiveShadow = true;
  scene.add(plateStuds);

  const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(GRID, GRID), new THREE.MeshBasicMaterial());
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.visible = false;
  scene.add(groundPlane);

  // ---------- 零件几何（按 种类|尺寸|厚度|朝向 缓存，合并成一个 BufferGeometry） ----------
  function mergeParts(parts) {
    const pos = [], nor = [], idx = [];
    // 多颜色零件：子部件可以带 color 属性（顶点色），没带的按白色处理（= 用零件本身的颜色）
    const painted = parts.some(p => p.attributes.color);
    const col = [];
    let base = 0;
    parts.forEach(p => {
      const pa = p.attributes.position.array, na = p.attributes.normal.array, ca = painted && p.attributes.color ? p.attributes.color.array : null;
      for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); }
      const n = p.attributes.position.count;
      if (painted) for (let i = 0; i < n; i++) { col.push(ca ? ca[i * 3] : 1, ca ? ca[i * 3 + 1] : 1, ca ? ca[i * 3 + 2] : 1); }
      if (p.index) { const ia = p.index.array; for (let i = 0; i < ia.length; i++) idx.push(ia[i] + base); }
      else for (let i = 0; i < n; i++) idx.push(i + base);
      base += n;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (painted) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  const studPart = (x, y, z) => {
    const s = new THREE.LatheGeometry([
      new THREE.Vector2(0.30, -0.09), new THREE.Vector2(0.30, 0.055),
      new THREE.Vector2(0.255, 0.09), new THREE.Vector2(0.0, 0.09)
    ], 14);
    s.translate(x, y, z);
    return s;
  };
  const chamferBox = (bw, bh, bd, x, y, z) => {
    const b = Math.min(0.026, bw * 0.18, bh * 0.18, bd * 0.18);
    const cw = Math.max(0.04, bw - 2 * b), cd = Math.max(0.04, bd - 2 * b), ch = Math.max(0.04, bh - 2 * b);
    const shp = new THREE.Shape();
    shp.moveTo(-cw / 2, -cd / 2); shp.lineTo(cw / 2, -cd / 2); shp.lineTo(cw / 2, cd / 2); shp.lineTo(-cw / 2, cd / 2); shp.closePath();
    const g = new THREE.ExtrudeGeometry(shp, { depth: ch, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: b, bevelThickness: b, curveSegments: 1 });
    g.rotateX(Math.PI / 2);
    g.translate(x, y + ch / 2, z);
    return g;
  };
  const geoCache = new Map();
  const cachedGeos = new Set();
  function pieceGeometry(shape, w, d, h, dir) {
    const gk = shape + '|' + w + 'x' + d + 'x' + h + '|' + dir;
    if (geoCache.has(gk)) return geoCache.get(gk);
    const H = h * PLATE_H;
    const parts = [];
    const alongX = dir % 2 === 0;                 // 斜面/滑梯/轨道/拱门 的"长度"方向
    const L = alongX ? w : d, W = alongX ? d : w;
    const alongX2 = w > d;                        // 只能左右翻转的 1x2 零件（跳板/百叶板/屋顶瓦/把手板）：朝向 1 时 w/d 已对调，长边在 x
    // 小工具：盒子 / 圆柱（已平移到位）、给子部件上色（多颜色零件）、整体按朝向旋转
    const box = (bw, bh, bd, x, y, z) => { const g = new THREE.BoxGeometry(bw, bh, bd); g.translate(x, y, z); return g; };
    const cyl = (r, h, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, h, 24); g.translate(x, y, z); return g; };
    const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const turn = () => parts.forEach(p => p.rotateY(-dir * Math.PI / 2));
    if (shape === 'brick' || shape === 'plate' || shape === 'tile') {
      parts.push(chamferBox(w - GAP, H - GAP, d - GAP, 0, H / 2, 0));
      if (shape !== 'tile') for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) parts.push(studPart(i - (w - 1) / 2, H + 0.09 - GAP / 2, j - (d - 1) / 2));
    } else if (shape === 'round' || shape === 'roundplate') {
      const c = new THREE.CylinderGeometry(0.46, 0.46, H - GAP, 24);
      c.translate(0, H / 2, 0);
      parts.push(c, studPart(0, H + 0.09 - GAP / 2, 0));
    } else if (shape === 'wheel') {
      // 车轮：轮胎轴向沿 x、直径沿 z（长边），再按朝向整体旋转。
      // 直径 = 占位长边，高度占 5 个板厚(2.0)，正好把车轮包在自己的格子里，上面可以继续放车身
      const dia = W - 0.06, thick = Math.max(0.4, Math.min(L, 1.2) - 0.3), y0 = dia / 2;
      const axle = (r, t, seg) => { const g = new THREE.CylinderGeometry(r, r, t, seg); g.rotateZ(Math.PI / 2); g.translate(0, y0, 0); return g; };
      parts.push(paint(axle(dia / 2, thick, 36), 0x1b1b1b));                 // 黑色轮胎
      parts.push(paint(axle(dia / 2 * 0.58, thick + 0.06, 24), 0xcfd4d6));   // 灰色轮毂
      parts.push(paint(axle(0.16, thick + 0.16, 12), 0xf5cd2f));             // 黄色轴心
      turn();
    } else if (shape === 'jumper') {
      // 跳板：1x2 薄板，正中间只有一个凸点（落在两个格子的交界上，不在格子角上）。
      // dirs=2 的零件不整体旋转：朝向 1 时 w/d 已经对调，直接按 w/d 画就是转好的样子
      parts.push(chamferBox(w - GAP, H - GAP, d - GAP, 0, H / 2, 0));
      parts.push(studPart(0, H + 0.09 - GAP / 2, 0));
    } else if (shape === 'cone') {
      // 圆锥：下半截是圆柱，上半截收成尖顶（和圆砖一样占 1 格、3 板高）
      const base = new THREE.CylinderGeometry(0.46, 0.46, H * 0.5, 24);
      base.translate(0, H * 0.25, 0);
      const tip = new THREE.CylinderGeometry(0.3, 0.46, H - GAP - H * 0.5, 24);   // 收到和凸点一样粗的平顶
      tip.translate(0, H * 0.5 + (H - GAP - H * 0.5) / 2, 0);
      parts.push(base, tip, studPart(0, H + 0.09 - GAP / 2, 0));                    // 真实的 1x1 圆锥顶上有一个凸点
    } else if (shape === 'fence') {
      // 栅栏：1x4 矮栅栏（1 块砖高）：长边方向两根立柱 + 上下两条横杆 + 中间一根竖条，按朝向整体旋转
      const t = 0.18, hh = H - GAP, px = L / 2 - t / 2 - GAP / 2;
      for (const s of [-1, 1]) parts.push(box(t, hh, t, s * px, hh / 2, 0));         // 两根立柱
      parts.push(box(L - GAP, 0.16, 0.44, 0, 0.08, 0));                           // 底梁：插在下面的凸点上（真实栅栏的底座）
      for (const y of [hh * 0.3, hh * 0.82]) parts.push(box(L - GAP, 0.12, 0.12, 0, y, 0));   // 两条横杆
      parts.push(box(0.12, hh - 0.4, 0.12, 0, hh / 2 + 0.08, 0));                      // 中间竖条
      turn();
    } else if (shape === 'grille') {
      // 百叶板：1x2 光面板（没有凸点），表面沿长边有几条平行的凸条，凸条不高过板面
      parts.push(box(w - GAP, H - GAP, d - GAP, 0, H / 2, 0));
      const n = 4, span = 0.7;                                        // 凸条分布在短边方向
      for (let i = 0; i < n; i++) {
        const off = -span / 2 + span * i / (n - 1), len = (alongX2 ? w : d) - 0.3;
        parts.push(alongX2 ? box(len, 0.06, 0.1, 0, H - GAP / 2, off) : box(0.1, 0.06, len, off, H - GAP / 2, 0));
      }
    } else if (shape === 'flag') {
      // 旗子：1x1 占位，细杆 4 块砖高 + 一面旗；旗面收在占位范围内。杆和旗用 paint 固定颜色
      const hh = H - GAP;
      parts.push(paint(cyl(0.46, 0.3, 0, 0.15, 0), 0x8a8f93));                     // 底座：一块 1x1 圆板，插在下面的凸点上
      parts.push(paint(cyl(0.06, hh - 0.3, 0, 0.3 + (hh - 0.3) / 2, 0), 0x8a8f93));   // 灰色旗杆
      const fw = 0.42, fh = 0.6, fy = hh - fh - 0.1;                                // 旗面从杆身向 +x 展开，不超出格子
      parts.push(paint(box(fw, fh, 0.05, fw / 2 + 0.06, fy + fh / 2, 0), 0xd01012)); // 红色旗面
      const knob = new THREE.SphereGeometry(0.09, 12, 8);
      knob.translate(0, hh - 0.02, 0);
      parts.push(paint(knob, 0xf5cd2f));                                            // 黄色杆顶
      turn();
    } else if (shape === 'bush') {
      // 灌木：1x1 的绿色圆球，稍微压扁
      parts.push(paint(cyl(0.42, 0.24, 0, 0.12, 0), 0x2f8f3e));                   // 底座：绿色圆台，插在下面的凸点上
      const ball = new THREE.SphereGeometry(0.44, 20, 14);
      ball.scale(1, 0.85, 1);
      ball.translate(0, 0.24 + 0.44 * 0.8, 0);
      parts.push(paint(ball, 0x2f8f3e));
    } else if (shape === 'trafficcone') {
      // 交通锥：橙色方底座 + 橙色锥体 + 一圈白色条（用 paint 固定颜色）
      const ORANGE = 0xd67923, WHITE = 0xf4f4f4, baseH = 0.12, coneH = H - GAP - baseH;
      parts.push(paint(box(0.9, baseH, 0.9, 0, baseH / 2, 0), ORANGE));                 // 方形底座
      const cone = new THREE.ConeGeometry(0.34, coneH, 24);
      cone.translate(0, baseH + coneH / 2, 0);
      parts.push(paint(cone, ORANGE));
      const band = new THREE.CylinderGeometry(0.21, 0.25, 0.16, 24);                     // 白色条：卡在锥体中段
      band.translate(0, baseH + coneH * 0.5, 0);
      parts.push(paint(band, WHITE));
    } else if (shape === 'rooftile') {
      // 屋顶瓦：1x2 薄板，表面是半个圆柱（弧顶），轴向沿长边；半径 = 板厚，弧顶刚好到占位顶面
      const r = H - GAP, len = alongX2 ? w : d;
      const half = new THREE.CylinderGeometry(r, r, len - GAP, 24, 1, false, 0, Math.PI);
      half.rotateZ(Math.PI / 2);                 // 圆柱轴向变成 x
      if (!alongX2) half.rotateY(Math.PI / 2);   // 长边在 z 时再转 90°
      half.translate(0, GAP / 2, 0);             // 圆心落在板底，上半圆凸出
      parts.push(half);
    } else if (shape === 'roundtile') {
      // 圆光面板：1x1 圆形光面板，中间一个浅浅的圆孔（用深色小圆柱表示）
      const body = new THREE.CylinderGeometry(0.46, 0.46, H - GAP, 24);
      body.translate(0, H / 2, 0);
      parts.push(body);
      const hole = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16);
      hole.translate(0, H - GAP / 2 - 0.02, 0);
      parts.push(paint(hole, 0x3a3a3a));
    } else if (shape === 'handle') {
      // 把手板：1x2 光面板，顶上一个横向的把手（两条腿 + 一根横杆）；板做薄一点，把手整体不超出占位高度
      const bh = H * 0.5;                                                 // 板体只占下半，给把手留出高度
      parts.push(box(w - GAP, bh, d - GAP, 0, bh / 2, 0));
      const t = 0.14, legH = H - bh - 0.1, legY = bh + legH / 2, barY = H - 0.05;   // 横杆顶面 = H - 0.05 + 0.05
      for (const s of [-1, 1]) parts.push(alongX2 ? box(0.14, legH, t, s * 0.3, legY, 0) : box(t, legH, 0.14, 0, legY, s * 0.3));
      parts.push(alongX2 ? box(0.74, 0.1, t, 0, barY, 0) : box(t, 0.1, 0.74, 0, barY, 0));
    } else if (shape === 'lattice') {
      // 下面是一根实心的底梁（看着是"坐在"下层零件上），上面一根细横杆，中间每格一个 X
      const base = new THREE.BoxGeometry(L - GAP, 0.3, 0.44); base.translate(0, 0.15, 0); parts.push(base);
      const top = new THREE.BoxGeometry(L - GAP, 0.16, 0.36); top.translate(0, H - 0.08, 0); parts.push(top);
      for (let i = 0; i < L; i++) { const st = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14); st.translate(-L / 2 + i + 0.5, H + 0.08 - GAP / 2, 0); parts.push(st); }   // 顶上一排凸点，上面的零件插在上面
      for (const sgn of [-1, 1]) { const p = new THREE.BoxGeometry(0.24, H - GAP, 0.36); p.translate(sgn * (L / 2 - 0.12), H / 2, 0); parts.push(p); } // 两端立柱
      const inner = H - 0.46, dl = Math.hypot(1, inner), ang = Math.atan2(inner, 1);
      for (let i = 0; i < L; i++) for (const sgn of [-1, 1]) {   // 每一格一个 X
        const dg = new THREE.BoxGeometry(dl, 0.15, 0.2); dg.rotateZ(sgn * ang); dg.translate(-L / 2 + i + 0.5, 0.3 + inner / 2, 0); parts.push(dg);
      }
      if (dir % 2 === 1) turn();
    } else if (shape === 'slope') {
      const sh = new THREE.Shape();
      const f = Math.min(L - GAP - 0.1, Math.max(0.6, L / 2));   // 真实斜面：高处有一小块平面，上面带凸点，然后 45° 斜下去
      sh.moveTo(0, 0); sh.lineTo(L - GAP, 0); sh.lineTo(L - GAP, 0.2); sh.lineTo(f, H - GAP); sh.lineTo(0, H - GAP); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: W - GAP, bevelEnabled: false });
      g.translate(-L / 2 + GAP / 2, 0, -(W - GAP) / 2);
      g.rotateY(-dir * Math.PI / 2);
      parts.push(g);
      for (let j = 0; j < W; j++) parts.push(studPart(-L / 2 + f / 2, H + 0.09 - GAP / 2, j - (W - 1) / 2).rotateY(-dir * Math.PI / 2));   // 平面上的凸点
    } else if (shape === 'slide') {
      // 滑道从零件一端(x=-L/2)的顶面降到另一端(x=+L/2)的底面，必须落在零件自己的占位范围内
      // （物理计算 pieceSurface 就是按这个位置算的；以前这里整体偏了 L/2，滑道伸出零件外悬空）
      const drop = H - 0.2, ang = Math.atan2(drop, L), len = Math.hypot(L, drop);
      // U 形滑道：有厚度的底板 + 两侧挡板 + 顶端一小段平台（球/小车先落稳再往下滑）
      const onRamp = (g) => { g.rotateZ(-ang); g.translate(0, (H + 0.2) / 2 - 0.11, 0); return g; };
      parts.push(onRamp(new THREE.BoxGeometry(len, 0.22, W - GAP)));
      for (const s of [-1, 1]) {
        const wall = new THREE.BoxGeometry(len, 0.5, 0.2);
        wall.translate(0, 0.3, s * (W / 2 - 0.1));
        parts.push(onRamp(wall));
      }
      const lip = new THREE.BoxGeometry(0.5, 0.22, W - GAP);
      lip.translate(-L / 2 + 0.25, H - 0.11, 0);
      parts.push(lip);
      parts.push(box(0.6, H - 0.22 - GAP / 2, W - GAP, -L / 2 + 0.3 + GAP / 4, (H - 0.22 - GAP / 2) / 2, 0));   // 高的一头下面是实心的支座，踩在下面的零件上
      for (let j = 0; j < W; j++) parts.push(studPart(-L / 2 + 0.25, H + 0.09 - GAP / 2, j - (W - 1) / 2));   // 顶端平台上的凸点
      // 朝向为奇数时零件的"长度"在 z 方向：和斜面一样绕 y 轴转 90°
      if (dir % 2 === 1) for (const p of parts) p.rotateY(-dir * Math.PI / 2);
    } else if (shape === 'track') {
      for (const s of [-1, 1]) { const r = new THREE.BoxGeometry(L - GAP, 0.3, 0.18); r.translate(0, 0.15, s * 0.34); parts.push(r); }
      for (let i = 0; i < L; i++) { const t = new THREE.BoxGeometry(0.26, 0.12, W - GAP); t.translate(-L / 2 + i + 0.5, 0.06, 0); parts.push(t); }
      if (dir % 2 === 1) for (const p of parts) p.rotateY(-dir * Math.PI / 2);
    } else if (shape === 'arch') {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(L - GAP, 0); sh.lineTo(L - GAP, H - GAP); sh.lineTo(0, H - GAP); sh.closePath();
      const hole = new THREE.Path(), r = Math.min(0.42, (L - GAP) / 2 - 0.05), cx = (L - GAP) / 2;
      hole.moveTo(cx - r, 0); hole.lineTo(cx - r, 0.45); hole.absarc(cx, 0.45, r, Math.PI, 0, true); hole.lineTo(cx + r, 0); hole.closePath();
      sh.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(sh, { depth: W - GAP, bevelEnabled: false });
      g.translate(-L / 2 + GAP / 2, 0, -(W - GAP) / 2);
      g.rotateY(-dir * Math.PI / 2);
      parts.push(g);
      for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) parts.push(studPart(-L / 2 + i + 0.5, H + 0.09 - GAP / 2, j - (W - 1) / 2).rotateY(-dir * Math.PI / 2));   // 真实的拱门砖顶上有一排凸点
    } else if (shape === 'curved') {
      // 圆弧斜面：侧面是四分之一椭圆（顶端竖直、底端水平），顶面圆滑
      const shp = new THREE.Shape();
      const cf = Math.min(L - GAP - 0.1, Math.max(0.6, L / 2));   // 高处留一小块平面放凸点，再从那里弧形滑下来
      shp.moveTo(-L / 2, 0); shp.lineTo(L / 2 - GAP, 0);
      for (let i = 0; i <= 10; i++) { const t = (1 - i / 10) * Math.PI / 2; shp.lineTo(-L / 2 + cf + (L - GAP - cf) * (1 - Math.cos(t)), (H - GAP) * Math.cos(t)); }
      shp.lineTo(-L / 2, H - GAP);                            // 高处的平面
      shp.closePath();
      const g = new THREE.ExtrudeGeometry(shp, { depth: W - GAP, bevelEnabled: false });
      g.translate(0, 0, -(W - GAP) / 2);
      parts.push(g);
      for (let j = 0; j < W; j++) parts.push(studPart(-L / 2 + cf / 2, H + 0.09 - GAP / 2, j - (W - 1) / 2));   // 平面上的凸点
      turn();
    } else if (shape === 'stairs') {
      // 2 级台阶：靠 -x 的一级有 2 块砖高，靠 +x 的一级有 1 块砖高
      const half = L / 2;
      parts.push(box(half - GAP / 2, H - GAP, W - GAP, -half / 2 - GAP / 4, (H - GAP) / 2, 0));
      parts.push(box(half - GAP / 2, H / 2 - GAP, W - GAP, half / 2 + GAP / 4, (H / 2 - GAP) / 2, 0));
      for (let i = 0; i < L; i++) for (let j = 0; j < W; j++) parts.push(studPart(-L / 2 + i + 0.5, (i < L / 2 ? H : H / 2) + 0.09 - GAP / 2, j - (W - 1) / 2));   // 每一级台阶面上的凸点
      turn();
    } else if (shape === 'window' || shape === 'door') {
      const t = 0.18, ow = L - GAP, oh = H - GAP;
      const WHITE = 0xf4f4f4, GLASS = 0xbfe6f7, BROWN = 0x7b3a1a;
      const bar = (bw, bh, bd, x, y, hex) => parts.push(paint(box(bw, bh, bd, x, y, 0), hex));
      bar(t, oh, 0.5, -ow / 2 + t / 2, oh / 2, WHITE);                 // 左右门/窗框
      bar(t, oh, 0.5, ow / 2 - t / 2, oh / 2, WHITE);
      bar(ow - 2 * t, t, 0.5, 0, oh - t / 2, WHITE);                   // 上下横框
      bar(ow - 2 * t, t, 0.5, 0, t / 2, WHITE);
      if (shape === 'window') {
        bar(ow - 2 * t, 0.1, 0.5, 0, oh / 2, WHITE);                   // 中间横档
        bar(ow - 2 * t, oh - 2 * t, 0.06, 0, oh / 2, GLASS);           // 玻璃
      } else {
        const dh = oh * 0.62;                                           // 门板占下方约 3/5
        bar(ow - 2 * t - 0.04, dh - t, 0.22, 0, t + (dh - t) / 2, BROWN);
        bar(ow - 2 * t, oh - dh - t, 0.06, 0, dh + (oh - dh - t) / 2, GLASS);
        bar(0.1, 0.1, 0.1, ow / 2 - t - 0.14, dh * 0.55, 0xf5cd2f);     // 门把手
      }
      turn();
    } else if (shape === 'ladder') {
      const hh = H - GAP;
      parts.push(box(0.14, hh, 0.24, -0.3, hh / 2, 0), box(0.14, hh, 0.24, 0.3, hh / 2, 0));   // 两根立杆
      for (let y = 0.4; y < hh; y += 0.7) parts.push(box(0.46, 0.1, 0.12, 0, y, 0));          // 横档
      turn();
    } else if (shape === 'tree') {
      parts.push(paint(box(w - GAP, 0.3, d - GAP, 0, 0.15, 0), 0x6b4a2b));         // 底座：一块薄板，插在下面的凸点上
      parts.push(paint(cyl(0.3, 1.3, 0, 0.95, 0), 0x7b3f1d));                                   // 树干
      parts.push(paint(cyl(0.95, 0.9, 0, 1.8, 0), 0x2f8f3e));                                   // 树冠（三层）
      parts.push(paint(cyl(0.7, 0.85, 0, 2.675, 0), 0x37a347));
      parts.push(paint(cyl(0.42, 0.7, 0, 3.45, 0), 0x3fb350));
    } else if (shape === 'feeder') {
      // 出球口：2x2 蓝色底座 + 黄色出球环 + 白色箭头（箭头 = 吐球方向），按朝向整体旋转
      parts.push(paint(chamferBox(w - GAP, 0.34, d - GAP, 0, 0.17, 0), 0x2f6fd0));     // 蓝色底板
      parts.push(paint(box(0.8, 0.3, 1.1, -0.15, 0.34 + 0.15, 0), 0xf5cd2f));         // 黄色炮架
      const barrel = new THREE.CylinderGeometry(0.27, 0.3, 1.7, 20);                  // 横着的炮管：炮口朝 +x
      barrel.rotateZ(-Math.PI / 2); barrel.translate(0, 0.66, 0);
      parts.push(paint(barrel, 0x4a5158));
      const muzzle = new THREE.CylinderGeometry(0.35, 0.35, 0.22, 20);               // 红色炮口环
      muzzle.rotateZ(-Math.PI / 2); muzzle.translate(0.74, 0.66, 0);
      parts.push(paint(muzzle, 0xd01012));
      const knob = new THREE.SphereGeometry(0.16, 10, 8); knob.translate(-0.86, 0.66, 0);
      parts.push(paint(knob, 0xd01012));                                             // 炮尾的小球
      turn();
    } else if (shape === 'bumper') {
      // 弹跳板：黑色底座 + 红色柱身 + 一圈白环
      parts.push(paint(cyl(0.46, 0.2, 0, 0.1, 0), 0x2b2f33));
      parts.push(paint(cyl(0.38, H - GAP - 0.2, 0, 0.2 + (H - GAP - 0.2) / 2, 0), 0xd01012));
      parts.push(paint(cyl(0.41, 0.2, 0, H * 0.5, 0), 0xf4f4f4));
    } else if (shape === 'domino') {
      // 多米诺：1x1、2 块砖高的黑色薄片（朝向 0 时薄片沿 x），带白点；白色小底座
      const thin = 0.24, hh = H - GAP;
      parts.push(paint(box(0.86, 0.14, 0.86, 0, 0.07, 0), 0xf4f4f4));
      parts.push(paint(box(thin, hh - 0.14, 0.78, 0, 0.14 + (hh - 0.14) / 2, 0), 0x1b1b1b));
      for (const y of [hh * 0.3, hh * 0.56, hh * 0.82]) for (const z of [-0.18, 0.18]) {
        const pip = new THREE.SphereGeometry(0.06, 8, 6);
        pip.scale(0.5, 1, 1); pip.translate(thin / 2 - 0.01, y, z);
        parts.push(paint(pip, 0xf4f4f4));
      }
      turn();
    } else if (shape === 'target') {
      // 终点靶：2x2 白色薄板 + 红白同心圆
      parts.push(paint(box(w - GAP, H - GAP, d - GAP, 0, H / 2, 0), 0xf4f4f4));
      parts.push(paint(cyl(0.74, 0.04, 0, H - 0.03, 0), 0xd01012));
      parts.push(paint(cyl(0.5, 0.04, 0, H - 0.01, 0), 0xf4f4f4));
      parts.push(paint(cyl(0.26, 0.04, 0, H + 0.01, 0), 0xd01012));
    } else if (shape === 'gear') {
      // 齿轮：自己会转的装饰件（1x1、一个板厚）。绕自身中轴旋转，所以几何必须居中
      parts.push(paint(cyl(0.3, H - GAP, 0, H / 2, 0), 0x6f7b84));            // 齿轮盘
      for (let i = 0; i < 8; i++) {
        const t = box(0.2, H - GAP, 0.15, 0.4, H / 2, 0);
        t.rotateY(i / 8 * Math.PI * 2);                                        // 8 个齿均匀分布
        parts.push(paint(t, 0x8a959e));
      }
      parts.push(paint(cyl(0.1, H - GAP + 0.04, 0, H / 2, 0), 0xf5cd2f));     // 轴心
    } else if (shape === 'flower') {
      parts.push(paint(cyl(0.3, 0.2, 0, 0.1, 0), 0x2f8f3e));                                   // 底座：绿色小圆板
      parts.push(paint(cyl(0.08, 0.7, 0, 0.55, 0), 0x2f8f3e));                                   // 茎
      parts.push(paint(cyl(0.42, 0.16, 0, 0.98, 0), 0xe8467c));                                  // 花瓣
      parts.push(paint(cyl(0.18, 0.2, 0, 1.16, 0), 0xf5cd2f));                                   // 花心
    } else if (shape === 'minifig') {
      const B = 0x1e5aa8, R = 0xd01012, Y = 0xf5cd2f, S = 0x5c3a21;
      parts.push(paint(box(0.9, 0.2, 0.6, 0, 0.1, 0), 0xcfd4d6));                  // 底座：小人站在一块薄板上
      for (const x of [-0.2, 0.2]) parts.push(paint(box(0.36, 0.8, 0.5, x, 0.4, 0), B));          // 腿
      parts.push(paint(box(0.78, 0.22, 0.5, 0, 0.91, 0), B));                                      // 腰
      parts.push(paint(box(0.78, 0.62, 0.5, 0, 1.33, 0), R));                                      // 身体
      for (const x of [-0.49, 0.49]) {
        parts.push(paint(box(0.2, 0.56, 0.44, x, 1.33, 0), R));                                    // 手臂
        parts.push(paint(box(0.16, 0.16, 0.3, x, 0.98, 0), Y));                                    // 手
      }
      parts.push(paint(cyl(0.3, 0.5, 0, 1.89, 0), Y));                                             // 头
      parts.push(paint(cyl(0.32, 0.16, 0, 2.2, 0), S));                                            // 头发
      turn();
    }
    const geo = mergeParts(parts);
    geoCache.set(gk, geo);
    cachedGeos.add(geo);
    return geo;
  }
  const matCache = new Map();
  function brickMaterial(hex) {
    if (!matCache.has(hex)) matCache.set(hex, new THREE.MeshPhysicalMaterial({
      color: hex, roughness: 0.24, metalness: 0.0, clearcoat: 0.55, clearcoatRoughness: 0.16, envMapIntensity: 0.78
    }));
    return matCache.get(hex);
  }
  // 多颜色零件（窗户、门、小树、小花、小人）用的材质：颜色画在几何体的顶点上，材质本身是白色
  const paintedMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.26, metalness: 0.0, clearcoat: 0.52, clearcoatRoughness: 0.16, envMapIntensity: 0.78
  });
  function meshOf(b, mat, allowPaint) {
    const geo = pieceGeometry(pieceId(b), b.w, b.d, b.h, b.dir || 0);
    const m = new THREE.Mesh(geo, allowPaint && geo.attributes.color ? paintedMaterial : mat);   // 预览/高亮块仍用传入的半透明材质
    m.position.set(b.x + b.w / 2, b.y * PLATE_H, b.z + b.d / 2);
    return m;
  }

  const brickGroup = new THREE.Group();
  let spinMeshes = [];               // 会自己转的零件（齿轮）
  const animGroup = new THREE.Group();
  const slotGroup = new THREE.Group();
  const previewGroup = new THREE.Group();
  const entityGroup = new THREE.Group();
  const debrisGroup = new THREE.Group();
  scene.add(brickGroup, animGroup, slotGroup, previewGroup, entityGroup, debrisGroup);
  const animating = [];
  const animatingSet = new Set();
  function animatePlace(b) {
    const m = meshOf(b, brickMaterial(b.color), true);
    m.castShadow = true; m.receiveShadow = true;
    const targetY = b.y * PLATE_H;
    m.position.y = targetY + 0.34;
    animGroup.add(m);
    animatingSet.add(b);
    animating.push({ brick: b, mesh: m, t: 0, dur: 0.135, targetY });
  }

  function clearGroup(group, { disposeGeo = false, disposeMat = false } = {}) {
    for (const obj of group.children) {
      if (disposeGeo && obj.geometry && !cachedGeos.has(obj.geometry)) obj.geometry.dispose();
      if (disposeMat && obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    }
    group.clear();
  }

  let autoSaveTimer = 0;
  function scheduleAutoSave() {
    if (mode !== 'free' || guided || level || baby) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      if (mode !== 'free' || !state.bricks.length) return;
      try { localStorage.setItem(AUTO_KEY, JSON.stringify({ at: Date.now(), bricks: state.bricks.map(b => ({ x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, ci: b.ci, shape: b.shape, dir: b.dir })) })); } catch (e) { /* ignore */ }
    }, 700);
  }
  function syncBrickMeshes() {
    clearGroup(brickGroup, { disposeGeo: true });
    // 把"单色积木"按颜色合并成一个 Mesh：每帧的绘制调用从"积木块数"降到"颜色数"，
    // 大模型（100+ 块）在手机上不会再因为 100 多次 draw call 掉帧。
    // 多色零件（窗户/门/树/花/小人/车轮）各自保留一个 Mesh，数量本来就少。
    // 拾取不再依赖 Mesh 的身份：见 brickIndexFromPoint（从命中点和法线反算格子）。
    const byColor = new Map();
    const solo = [];
    const spin = [];
    dominoes.length = 0;
    state.bricks.forEach((b) => {
      if (animatingSet.has(b)) return;
      const m = meshOf(b, brickMaterial(b.color), true);
      m.castShadow = true; m.receiveShadow = true;
      if (pieceId(b) === 'gear') {          // 齿轮：单独一个 Mesh，主循环里让它转
        m.userData.brick = b;
        m.rotation.y = b.angle || 0;
        spin.push(m);
        brickGroup.add(m);
        return;
      }
      if (pieceId(b) === 'domino') {         // 多米诺：单独一个 Mesh，倒下时绕底边旋转（见 applyDominoPose）
        applyDominoPose(m, b);
        dominoes.push({ brick: b, mesh: m });
        solo.push(m);
        return;
      }
      if (m.material === paintedMaterial) solo.push(m);
      else {
        if (!byColor.has(b.color)) byColor.set(b.color, []);
        byColor.get(b.color).push(m);
      }
    });
    for (const [color, list] of byColor) {
      if (list.length === 1) { brickGroup.add(list[0]); continue; }
      const merged = mergeMeshes(list);
      merged.material = brickMaterial(color);
      merged.castShadow = true; merged.receiveShadow = true;
      brickGroup.add(merged);
    }
    for (const m of solo) brickGroup.add(m);
    brickGroup.updateMatrixWorld(true);
    spinMeshes = spin;
    const hasFeeder = state.bricks.some(b => pieceId(b) === 'feeder');   // 有出球口才显示「放球」
    $('btn-drop').classList.toggle('hidden', !hasFeeder || mode !== 'free');
    $('btn-drop-m').classList.toggle('hidden', !hasFeeder || mode !== 'free');
    if (level) renderLevelPanel();
    $('count').textContent = state.bricks.length;
    scheduleAutoSave();
    $('hudHeight').textContent = T('最高 ') + maxHeight() + T(' 层');
    checkChallenge();
  }

  // 把若干 Mesh（各自带 position 偏移）的几何合并成一个：位置/法线/索引直接拼接
  function mergeMeshes(meshes) {
    const pos = [], nor = [], idx = [];
    let base = 0;
    for (const m of meshes) {
      const g = m.geometry.clone();
      g.translate(m.position.x, m.position.y, m.position.z);
      const pa = g.attributes.position.array, na = g.attributes.normal.array;
      for (let i = 0; i < pa.length; i++) pos.push(pa[i]);
      for (let i = 0; i < na.length; i++) nor.push(na[i]);
      const ia = g.index.array;
      for (let i = 0; i < ia.length; i++) idx.push(ia[i] + base);
      base += g.attributes.position.count;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setIndex(idx);
    out.computeBoundingSphere();
    return new THREE.Mesh(out);
  }

  // 从射线命中点 + 表面法线反算落在哪块积木上（合并绘制后不能再用 Mesh 的 userData.index）。
  // 做法：先贴着表面挪 0.02 找格子（兼容铁轨枕木/把手板等超薄件），若命中上方凸点导致该层为空，再往里退 0.26。
  function brickIndexFromPoint(p, n) {
    const ex = 0.02, nx = n ? n.x : 0, ny = n ? n.y : 0, nz = n ? n.z : 0;
    const cx = Math.floor(p.x - nx * ex);
    const cz = Math.floor(p.z - nz * ex);
    const cy0 = Math.floor((p.y - ny * ex) / PLATE_H);
    let i = state.cells.get(key(cx, cy0, cz));
    if (i === undefined && ny > 0.3) {
      const cy1 = Math.floor((p.y - ny * 0.26) / PLATE_H);
      i = state.cells.get(key(cx, cy1, cz));
    }
    return i === undefined ? -1 : i;
  }

  // ---------- 小球 / 小车 / 炮弹：物理与碎裂积木 ----------
  const entities = [];
  const debris = [];
  const keysDown = new Set();
  const ballGeo = new THREE.SphereGeometry(0.36, 20, 16);
  const cannonGeo = new THREE.SphereGeometry(0.46, 18, 14);
  const cannonMat = new THREE.MeshPhysicalMaterial({ color: 0x262b30, roughness: 0.25, metalness: 0.65, clearcoat: 0.4 });
  const dynGhostGeo = new THREE.SphereGeometry(0.36, 16, 12);
  function makeCarMesh() {
    const g = new THREE.Group();
    const mAbs = (hex) => brickMaterial(hex);
    const addBox = (w, h, d, x, y, z, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
    };
    // 底盘 + 车身 + 引擎盖 + 尾翼 + 透明蓝驾驶舱 + 前大灯
    addBox(2.0, 0.28, 1.04, 0, 0.36, 0, mAbs(0x3a4046));
    addBox(1.86, 0.34, 0.98, 0.02, 0.64, 0, mAbs(0xc4281b));
    addBox(0.62, 0.22, 0.86, 0.56, 0.84, 0, mAbs(0xc4281b));
    addBox(0.9, 0.48, 0.82, -0.14, 1.04, 0, new THREE.MeshPhysicalMaterial({ color: 0x7fd2ff, roughness: 0.12, clearcoat: 0.8, transparent: true, opacity: 0.88 }));
    addBox(0.24, 0.12, 1.04, -0.82, 1.04, 0, mAbs(0xf5cd2f));
    addBox(0.14, 0.24, 0.14, -0.78, 0.88, -0.34, mAbs(0x1b1b1b));
    addBox(0.14, 0.24, 0.14, -0.78, 0.88, 0.34, mAbs(0x1b1b1b));
    for (const lz of [-0.3, 0.3]) addBox(0.08, 0.14, 0.18, 0.94, 0.68, lz, mAbs(0xfbe89a));
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.85 });
    const hubMat = mAbs(0xcfd4d6);
    const wheels = [];
    for (const x of [-0.62, 0.62]) for (const z of [-0.56, 0.56]) {
      const wg = new THREE.Group();
      wg.position.set(x, 0.3, z);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 18), tireMat);
      tire.rotation.x = Math.PI / 2; tire.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 12), hubMat);
      hub.rotation.x = Math.PI / 2;
      wg.add(tire, hub);
      g.add(wg);
      wheels.push(wg);
    }
    g.userData.wheels = wheels;
    return g;
  }
  function spawn(type, x, y, z) {
    if (entities.length >= 30) { const old = entities.shift(); entityGroup.remove(old.mesh); }
    if (type === 'cannon') {
      if (!preBlastBricks && state.bricks.length) {
        preBlastBricks = state.bricks.map(b => Object.assign({}, b));
        syncRestoreBtn();
      }
      const target = new THREE.Vector3(x, y + 0.15, z);
      const start = camera.position.clone().lerp(target, 0.22);
      const dir = target.clone().sub(start);
      const dist = dir.length() || 1;
      dir.normalize();
      const sp = 36, tFlight = dist / sp;
      const e = { type: 'cannon', r: 0.46, fric: 0.4, mesh: new THREE.Mesh(cannonGeo, cannonMat), pos: start, vel: dir.multiplyScalar(sp) };
      e.vel.y += 0.5 * GRAVITY * tFlight * 0.5;
      e.mesh.castShadow = true;
      entityGroup.add(e.mesh);
      entities.push(e);
      playCannon();
      return;
    }
    const isCar = type === 'car';
    const mesh = isCar ? makeCarMesh() : new THREE.Mesh(ballGeo, brickMaterial(COLORS[state.colorIdx].hex));
    const e = isCar
      ? { type: 'car', r: 0.52, fric: 0.55, mesh, yaw: 0, pitch: 0, wheels: mesh.userData.wheels }
      : { type: 'ball', r: 0.36, fric: 0.75, mesh };
    e.pos = new THREE.Vector3(x, y + e.r + 0.05, z);
    e.vel = new THREE.Vector3(0, 0, 0);
    if (isCar) {
      const a = state.dir * Math.PI / 2, sp = 9.5;
      e.vel.set(Math.cos(a) * sp, 0, Math.sin(a) * sp);
      e.yaw = -a;
      toast(T('小车已出发！方向键/WASD 驾驶，空格跳跃'));
    }
    e.mesh.castShadow = true;
    if (e.type === 'car') e.mesh.rotation.order = 'YXZ';
    entityGroup.add(e.mesh);
    entities.push(e);
    playSpawn();
  }
  function blastBricks(hitPos) {
    if (!state.bricks.length) return;
    const hits = [];
    state.bricks.forEach((b, i) => {
      const cx = b.x + b.w / 2, cy = (b.y + b.h / 2) * PLATE_H, cz = b.z + b.d / 2;
      const dist = Math.hypot(cx - hitPos.x, cy - hitPos.y, cz - hitPos.z);
      if (dist <= 2.45) hits.push({ i, b, dist, cx, cy, cz });
    });
    if (!hits.length) return;
    hits.sort((a, b) => a.dist - b.dist);
    const chosen = hits.slice(0, 14);
    const dropSet = new Set(chosen.map(h => h.i));
    state.bricks = state.bricks.filter((_, i) => !dropSet.has(i));
    rebuildCells();
    syncBrickMeshes();
    for (const h of chosen) {
      const m = meshOf(h.b, brickMaterial(h.b.color), true);
      m.castShadow = true;
      debrisGroup.add(m);
      const dx = h.cx - hitPos.x + (Math.random() - 0.5) * 0.6;
      const dy = h.cy - hitPos.y + 0.8;
      const dz = h.cz - hitPos.z + (Math.random() - 0.5) * 0.6;
      const len = Math.hypot(dx, dy, dz) || 1;
      const spd = 7 + Math.random() * 8;
      debris.push({
        mesh: m,
        pos: new THREE.Vector3(h.cx, h.cy, h.cz),
        vel: new THREE.Vector3(dx / len * spd, dy / len * spd + 3.5, dz / len * spd),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        life: 0, maxLife: 4.0,
      });
    }
    playSmash(chosen.length);
  }
  function clearEntities() {
    entities.forEach(e => entityGroup.remove(e.mesh));
    entities.length = 0;
    debris.forEach(d => debrisGroup.remove(d.mesh));
    debris.length = 0;
  }
  // ---------- 弹珠机关：出球口 / 多米诺 / 弹跳板 / 终点靶 ----------
  const dominoes = [];                  // { brick, mesh }：syncBrickMeshes 时重建
  const marbleFlash = [];              // 刚被命中的终点靶，用来做短暂的高亮冷却
  let marbleHitsTotal = 0;
  // 多米诺的姿势：没倒 = 原样；b.fall = {x, z, t} 表示朝 (x,z) 方向、进度 t（0→1）倒下。
  // 倒下时把几何原点挪到倒向那一侧的底边，再绕底边旋转，看起来就是从底边翻过去
  function applyDominoPose(m, b) {
    const f = b.fall;
    if (!f) return;
    const g = pieceGeometry('domino', b.w, b.d, b.h, b.dir || 0).clone();
    g.translate(-f.x * 0.5, 0, -f.z * 0.5);
    m.geometry = g;                     // 这份几何不在缓存里，clearGroup 会释放它
    m.position.x += f.x * 0.5; m.position.z += f.z * 0.5;
    const a = Math.PI / 2 * f.t * f.t;
    if (f.x) m.rotation.z = -f.x * a; else m.rotation.x = f.z * a;
  }
  function topple(b, fx, fz) {
    b.fall = { x: fx, z: fz, t: 0 };
    const d = dominoes.find(o => o.brick === b);
    if (d) applyDominoPose(d.mesh, b);
  }
  function marbleHits(e) {
    const sp = Math.hypot(e.vel.x, e.vel.z);
    for (const d of dominoes) {         // 球擦到立着的骨牌：朝球运动的方向把它撞倒
      const b = d.brick;
      if (b.fall) continue;
      const cx = b.x + b.w / 2, cz = b.z + b.d / 2, top = (b.y + b.h) * PLATE_H;
      const dx = e.pos.x - cx, dz = e.pos.z - cz;
      if (Math.abs(dx) > 0.62 || Math.abs(dz) > 0.62 || e.pos.y - e.r > top || e.pos.y + e.r < b.y * PLATE_H || sp < 0.35) continue;
      const alongX = (b.dir || 0) % 2 === 0;                       // 薄片沿 x（朝向 0/2）还是沿 z（1/3）
      const v = alongX ? e.vel.x : e.vel.z;
      const dir = v !== 0 ? Math.sign(v) : Math.sign(alongX ? dx : dz) || 1;
      topple(b, alongX ? dir : 0, alongX ? 0 : dir);
      e.vel.x *= 0.9; e.vel.z *= 0.9;
      playPop();
    }
    for (const b of state.bricks) {
      const id = pieceId(b);
      const cx = b.x + b.w / 2, cz = b.z + b.d / 2, top = (b.y + b.h) * PLATE_H;
      if (e.pos.y - e.r > top || e.pos.y + e.r < b.y * PLATE_H) continue;
      if (id === 'bumper') {            // 弹跳板：把球朝远离柱心的方向弹出去
        const dx = e.pos.x - cx, dz = e.pos.z - cz, dist = Math.hypot(dx, dz);
        if (dist > 0.92 || dist < 1e-4) continue;
        const out = Math.max(4.5, sp * 1.12);
        if (sp > 0.4) { e.vel.x = -e.vel.x / sp * out; e.vel.z = -e.vel.z / sp * out; }   // 有速度就沿来路弹回（玩家更好预判）
        else { e.vel.x = dx / dist * out; e.vel.z = dz / dist * out; }
        e.vel.y = Math.max(e.vel.y, 2.2);
        e.pos.x = cx + dx / dist * 0.95; e.pos.z = cz + dz / dist * 0.95;
        playBounce(6);
      } else if (id === 'target' && !(b.hitCd > 0)) {   // 终点靶：球贴着靶面滚过就算命中
        if (Math.abs(e.pos.x - cx) <= 1.0 && Math.abs(e.pos.z - cz) <= 1.0 && Math.abs(e.pos.y - e.r - top) < 0.45) {
          b.hitCd = 1.2; e.dead = true; marbleHitsTotal++;
          marbleFlash.push({ b, t: 0 });
          if (level) levelTargetHit();
          else {
            confetti(); playStepDone();
            setStatus('🎯 ' + T('命中终点！') + T('累计 ') + marbleHitsTotal + T(' 次'), false);
          }
        }
      }
    }
  }
  function stepMarbleBits(dt) {
    let chain = false;
    for (const d of dominoes) {         // 骨牌越倒越快；倒过约 23° 时推倒倒向那一侧的下一张
      const b = d.brick, f = b.fall;
      if (!f || f.t >= 1) continue;
      f.t = Math.min(1, f.t + dt * 2.6);
      const a = Math.PI / 2 * f.t * f.t;
      if (f.x) d.mesh.rotation.z = -f.x * a; else d.mesh.rotation.x = f.z * a;
      if (f.t > 0.5 && !f.pushed) {
        f.pushed = true;
        for (const n of dominoes) {
          const nb = n.brick;
          if (nb.fall) continue;
          const ax = nb.x - b.x, az = nb.z - b.z;
          const fwd = f.x ? ax * f.x : az * f.z, side = f.x ? Math.abs(az) : Math.abs(ax);
          if (fwd > 0 && fwd <= 2 && side <= 0.5) { topple(nb, f.x, f.z); chain = true; }
        }
      }
    }
    if (chain) playPop();
    for (let i = marbleFlash.length - 1; i >= 0; i--) {
      const m = marbleFlash[i];
      m.t += dt; m.b.hitCd = Math.max(0, 1.2 - m.t);
      if (m.t > 1.2) { m.b.hitCd = 0; marbleFlash.splice(i, 1); }
    }
  }
  // 让这些出球口各吐一颗球；放球前先把倒下的骨牌立起来
  function releaseMarbles(feeders) {
    if (!feeders.length) { toast(T('先放一个「出球口」零件，再让弹珠从它这里出发')); playWarn(); return; }
    let stood = 0;
    for (const d of dominoes) if (d.brick.fall) { delete d.brick.fall; stood++; }
    if (stood) syncBrickMeshes();
    for (const b of feeders) {
      const a = (b.dir || 0) * Math.PI / 2;
      const ca = Math.cos(a), sa = Math.sin(a), cx = b.x + b.w / 2, cz = b.z + b.d / 2;
      spawn('ball', cx + ca * 1.25, b.y * PLATE_H + 0.66 - 0.36, cz + sa * 1.25);   // 从炮口出来
      const e = entities[entities.length - 1];
      if (e && e.type === 'ball') e.vel.set(ca * 4.2, 0.3, sa * 4.2);
    }
    toast(T('弹珠出发！'));
  }
  function dropMarbles() { releaseMarbles(state.bricks.filter(b => pieceId(b) === 'feeder')); }
  function feederAt(clientX, clientY) {
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects(brickGroup.children, false);
    if (!hits.length) return null;
    const i = brickIndexFromPoint(hits[0].point, hits[0].face ? hits[0].face.normal : null);
    return i >= 0 && pieceId(state.bricks[i]) === 'feeder' ? state.bricks[i] : null;
  }

  // 某个零件在 (x,z) 处的顶面高度和坡度（gx,gz = 高度对 x,z 的导数）
  function pieceSurface(b, x, z) {
    const base = b.y * PLATE_H;
    const id = pieceId(b);
    if (id === 'slope' || id === 'slide' || id === 'curved') {
      const dir = b.dir || 0, alongX = dir % 2 === 0;
      const L = alongX ? b.w : b.d, t = alongX ? (x - b.x) / b.w : (z - b.z) / b.d;
      const prog = dir === 0 || dir === 1 ? t : 1 - t;
      const k = (b.h * PLATE_H - 0.2) / L;
      return { h: base + b.h * PLATE_H - prog * k * L, gx: alongX ? (dir === 0 ? -k : k) : 0, gz: alongX ? 0 : (dir === 1 ? -k : k) };
    }
    if (id === 'track') return { h: base + 0.3, gx: 0, gz: 0 };
    return { h: base + b.h * PLATE_H, gx: 0, gz: 0 };
  }
  // (x,z) 处不高于 maxY 的最高表面；底板顶面算 0；出界返回 null
  function surfaceAt(x, z, maxY) {
    const cx = Math.floor(x + HALF), cz = Math.floor(z + HALF);
    if (cx < 0 || cx >= GRID || cz < 0 || cz >= GRID) return null;
    let best = { h: 0, gx: 0, gz: 0 };
    const col = state.cols.get((cx - HALF) + ',' + (cz - HALF));
    if (!col) return best;
    const yMax = Math.min(MAX_Y, Math.floor(maxY / PLATE_H));
    for (const y of col) {
      if (y > yMax) continue;                       // 这一层比查询上限还高，跳过
      const i = state.cells.get(key(cx - HALF, y, cz - HALF));
      if (i === undefined) continue;
      if (state.bricks[i].fall) continue;              // 倒下（或正在倒）的多米诺不再挡球
      const s = pieceSurface(state.bricks[i], x, z);
      if (s.h <= maxY + 1e-6 && s.h > best.h) best = s;
    }
    return best;
  }
  function stepEntities(dt) {
    // 键盘操控最新的一辆小车（方向键 / WASD）
    let activeCar = null;
    if (mode === 'free') {
      for (let i = entities.length - 1; i >= 0; i--) if (entities[i].type === 'car') { activeCar = entities[i]; break; }
    }
    if (activeCar) {
      let turn = 0, drive = 0;
      if (keysDown.has('arrowleft') || keysDown.has('a')) turn += 1;
      if (keysDown.has('arrowright') || keysDown.has('d')) turn -= 1;
      if (keysDown.has('arrowup') || keysDown.has('w')) drive += 1;
      if (keysDown.has('arrowdown') || keysDown.has('s')) drive -= 1;
      if (turn) activeCar.yaw += turn * 3.1 * dt;
      if (drive) {
        const ax = Math.cos(activeCar.yaw) * drive * 26 * dt;
        const az = -Math.sin(activeCar.yaw) * drive * 26 * dt;
        activeCar.vel.x += ax; activeCar.vel.z += az;
        const sp = Math.hypot(activeCar.vel.x, activeCar.vel.z);
        if (sp > 14) { activeCar.vel.x *= 14 / sp; activeCar.vel.z *= 14 / sp; }
      }
    }
    for (const e of entities) {
      if (e.type === 'cannon') {
        e.vel.y -= GRAVITY * 0.5 * dt;
        e.pos.addScaledVector(e.vel, dt);
        const cx = Math.floor(e.pos.x), cy = Math.floor(e.pos.y / PLATE_H), cz = Math.floor(e.pos.z);
        let hit = false;
        for (let dx = -1; dx <= 1 && !hit; dx++) for (let dz = -1; dz <= 1 && !hit; dz++) for (let dy = -1; dy <= 1 && !hit; dy++) {
          if (state.cells.has(key(cx + dx, cy + dy, cz + dz))) hit = true;
        }
        if (hit) { blastBricks(e.pos); e.dead = true; }
        else if (e.pos.y <= 0.35) { blastBricks(e.pos); playBounce(10); e.dead = true; }
        if (e.pos.y < -6 || Math.abs(e.pos.x) > HALF + 16 || Math.abs(e.pos.z) > HALF + 16) e.dead = true;
        continue;
      }
      if (e.type === 'ball') marbleHits(e);      // 弹珠机关：撞多米诺 / 弹跳板 / 命中终点靶
      const r = e.r;
      const s0 = surfaceAt(e.pos.x, e.pos.z, e.pos.y - r + 0.08);
      const onGround = s0 && e.pos.y - r <= s0.h + 0.03;
      if (onGround) {
        e.vel.x += -s0.gx * GRAVITY * dt;
        e.vel.z += -s0.gz * GRAVITY * dt;
        const f = Math.max(0, 1 - e.fric * dt);
        e.vel.x *= f; e.vel.z *= f;
      }
      e.vel.y -= GRAVITY * dt;
      // 水平移动：前方如果有比脚下高 0.3 以上的台阶就算撞墙
      const lim = e.pos.y - r + 0.3;
      const nx = e.pos.x + e.vel.x * dt;
      const sx = surfaceAt(nx, e.pos.z, lim);
      if (sx === null || sx.h <= lim) e.pos.x = nx; else { playBounce(Math.abs(e.vel.x)); e.vel.x *= -0.45; }
      const nz = e.pos.z + e.vel.z * dt;
      const sz = surfaceAt(e.pos.x, nz, lim);
      if (sz === null || sz.h <= lim) e.pos.z = nz; else { playBounce(Math.abs(e.vel.z)); e.vel.z *= -0.45; }
      e.pos.y += e.vel.y * dt;
      const s1 = surfaceAt(e.pos.x, e.pos.z, e.pos.y);   // 表面比球心还低却卡住了 → 往上顶出来
      if (s1 && e.pos.y - r < s1.h) { e.pos.y = s1.h + r; if (e.vel.y < 0) e.vel.y = 0; }
      if (e.pos.y < -6 || Math.abs(e.pos.x) > HALF + 3 || Math.abs(e.pos.z) > HALF + 3) e.dead = true;
    }
    // 球和球之间的简单碰撞
    for (let i = 0; i < entities.length; i++) for (let j = i + 1; j < entities.length; j++) {
      const a = entities[i], b = entities[j];
      const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y, dz = b.pos.z - a.pos.z;
      const dist = Math.hypot(dx, dy, dz), min = a.r + b.r;
      if (dist > 0 && dist < min) {
        const nx = dx / dist, ny = dy / dist, nz = dz / dist, push = (min - dist) / 2;
        a.pos.x -= nx * push; a.pos.y -= ny * push; a.pos.z -= nz * push;
        b.pos.x += nx * push; b.pos.y += ny * push; b.pos.z += nz * push;
        const va = a.vel.x * nx + a.vel.y * ny + a.vel.z * nz, vb = b.vel.x * nx + b.vel.y * ny + b.vel.z * nz;
        const ex = (vb - va) * 0.8;
        a.vel.x += nx * ex; a.vel.y += ny * ex; a.vel.z += nz * ex;
        b.vel.x -= nx * ex; b.vel.y -= ny * ex; b.vel.z -= nz * ex;
      }
    }
    for (let i = entities.length - 1; i >= 0; i--) {
      const e = entities[i];
      if (e.dead) { entityGroup.remove(e.mesh); entities.splice(i, 1); continue; }
      e.mesh.position.copy(e.pos);
      const sp = Math.hypot(e.vel.x, e.vel.z);
      if (e.type === 'car') {
        e.mesh.position.y = e.pos.y - e.r + 0.02;
        if (sp > 0.45) {
          const forwardDot = e.vel.x * Math.cos(e.yaw) - e.vel.z * Math.sin(e.yaw);
          if (forwardDot >= -0.2) e.yaw = Math.atan2(-e.vel.z, e.vel.x);
        }
        const s = surfaceAt(e.pos.x, e.pos.z, e.pos.y - e.r + 0.1);
        const f = s ? -(s.gx * Math.cos(e.yaw) - s.gz * Math.sin(e.yaw)) : 0;
        e.pitch += (-Math.atan(f) - e.pitch) * Math.min(1, dt * 10);   // 下坡时车头朝下
        e.mesh.rotation.set(0, e.yaw, e.pitch);
        if (e.wheels && sp > 0.05) for (const w of e.wheels) w.rotation.z -= sp * dt / 0.28;
      } else if (sp > 0.05) {
        const axis = new THREE.Vector3(e.vel.z, 0, -e.vel.x).normalize();
        e.mesh.rotateOnWorldAxis(axis, sp * dt / e.r);
      }
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.life += dt;
      if (d.life >= d.maxLife) { debrisGroup.remove(d.mesh); debris.splice(i, 1); continue; }
      d.vel.y -= GRAVITY * dt;
      d.pos.addScaledVector(d.vel, dt);
      if (d.pos.y < 0.25) {
        d.pos.y = 0.25;
        if (Math.abs(d.vel.y) > 2.2) playBounce(Math.abs(d.vel.y) * 0.6);
        d.vel.y *= -0.42; d.vel.x *= 0.8; d.vel.z *= 0.8;
        d.rotVel.multiplyScalar(0.75);
      }
      d.mesh.position.copy(d.pos);
      d.mesh.rotation.x += d.rotVel.x * dt;
      d.mesh.rotation.y += d.rotVel.y * dt;
      d.mesh.rotation.z += d.rotVel.z * dt;
      if (d.life > d.maxLife - 0.6) {
        const sc = Math.max(0.01, (d.maxLife - d.life) / 0.6);
        d.mesh.scale.setScalar(sc);
      }
    }
  }

  // ---------- 自由模式：幽灵预览 ----------
  const ghostOk = new THREE.MeshStandardMaterial({ color: 0x44ff66, transparent: true, opacity: 0.45, depthWrite: false });
  const ghostBad = new THREE.MeshStandardMaterial({ color: 0xff3344, transparent: true, opacity: 0.45, depthWrite: false });
  const ghostFloat = new THREE.MeshStandardMaterial({ color: 0xffaa00, transparent: true, opacity: 0.45, depthWrite: false });   // 橙色 = 会悬空
  let ghost = null;
  let carrying = null;    // 长按拿在手里的积木：{ brick, from: {x,y,z} }（见输入部分的 beginCarry）
  let hover = null;        // 自由模式：预览数据；模型模式：{slot, brick, mesh}
  let hoverValid = false;

  function shape() { return SHAPES[state.shapeIdx]; }
  function currentSize() {
    const [w, d] = SIZES[state.sizeIdx];
    const swap = shape().dirs === 4 ? state.dir % 2 === 1 : state.dir === 1;
    return swap ? [d, w] : [w, d];
  }
  function setStatus(text, bad) {
    const st = $('status');
    st.className = bad ? 'bad' : '';
    st.textContent = text || '';
  }

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function setRay(clientX, clientY) {
    mouse.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
  }

  function pickFree(clientX, clientY, tpl) {
    // tpl：可选的"模板积木"。不传 = 用当前选中的零件；传了 = 按这块已有积木的尺寸/形状/颜色来算位置（长按移动时用）
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects([groundPlane, ...brickGroup.children], false);
    if (!hits.length) return null;
    const hit = hits[0];
    const p = hit.point.clone();
    if (!tpl && shape().dyn) return { dyn: true, x: p.x, y: p.y, z: p.z };
    const [w, d] = tpl ? [tpl.w, tpl.d] : currentSize();
    const h = tpl ? tpl.h : shape().h;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    let y;
    if (hit.object === groundPlane) {
      y = 0;
    } else {
      const bi = brickIndexFromPoint(hit.point, n);   // 合并绘制后从格子反算积木，不再看 Mesh 的身份
      const b = bi >= 0 ? state.bricks[bi] : null;
      if (!b) {
        y = 0;                                      // 找不到对应格子（理论上不会发生）：按地面处理
      } else if (n.y > 0.3 || hit.point.y >= (b.y + b.h) * PLATE_H - 0.06) {
        y = b.y + b.h;                       // 放在它顶上（包括扫到顶面凸点侧面/倒角时也不往下跳层）
      } else {
        p.addScaledVector(n, 0.5);           // 贴在它侧面
        y = b.y;
      }
    }
    let x = Math.round(p.x - w / 2);
    let z = Math.round(p.z - d / 2);
    x = Math.max(-HALF, Math.min(HALF - w, x));
    z = Math.max(-HALF, Math.min(HALF - d, z));
    return { x, y, z, w, d, h, ci: tpl ? tpl.ci : state.colorIdx, color: tpl ? tpl.color : COLORS[state.colorIdx].hex,
      shape: tpl ? pieceId(tpl) : shape().id, dir: tpl ? (tpl.dir || 0) : state.dir };
  }

  function pickGuided(clientX, clientY) {
    if (!guided || guided.locked) return null;
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects(slotGroup.children, false);
    // 高亮块是半透明的，鼠标底下可能叠着好几块：优先选最底层的那块（先砌下面再砌上面）
    let best = null;
    for (const h of hits) {
      const b = guided.steps[guided.si][h.object.userData.slot];
      if (!best || b.y < best.brick.y || (b.y === best.brick.y && h.distance < best.distance))
        best = { slot: h.object.userData.slot, brick: b, mesh: h.object, distance: h.distance };
    }
    return best;
  }

  function updateHoverVisual() {
    if (mode === 'baby') { updateBabyHighlight(); return; }
    if (mode === 'free' || mode === 'level') {
      if (ghost) { scene.remove(ghost); ghost = null; }
      if (!hover) { setStatus(''); return; }
      if (hover.dyn) {
        const isCannon = shape().id === 'cannon';
        ghost = new THREE.Mesh(dynGhostGeo, isCannon ? ghostBad : ghostOk);
        ghost.position.set(hover.x, hover.y + (isCannon ? 0.1 : 0.36), hover.z);
        scene.add(ghost);
        setStatus(isCannon ? T('点任意积木发射炮弹砸飞它，点「复原」随时还原') : T('点击放下') + shapeName(shape()) + (shape().id === 'car' ? T('，它会沿斜面滑下去') : ''));
        return;
      }
      ghost = new THREE.Mesh(pieceGeometry(hover.shape, hover.w, hover.d, hover.h, hover.dir), hoverValid ? (isSupported(hover) ? ghostOk : ghostFloat) : ghostBad);
      // 长按拿着的积木：预览略微抬高，看起来像"被拿在手里"
      ghost.position.set(hover.x + hover.w / 2, hover.y * PLATE_H + (carrying ? 0.5 : 0), hover.z + hover.d / 2);
      scene.add(ghost);
      if (!hoverValid) setStatus(T('❌ 这里放不下（重叠或越界）'), true);
      else if (carrying) setStatus(T('松手放到这里'));
      else if (!isSupported(hover)) setStatus(T('⚠ 这块底下是空的，会悬空'), true);
      else setStatus('');
      return;
    }
    if (mode === 'baby') return;
    if (!hover) { setStatus(''); return; }
    const b = hover.brick;
    const ok = selectionMatches(b);
    setStatus(ok ? T('✔ 点击放下 ') + partLabel(b) : T('这里需要 ') + partLabel(b) + T('，点上方零件选中它'), !ok);
  }
  // 砖/板不分横竖：1x2 和 2x1 是同一块零件，比较时把短边放前面
  function looseSize(w, d) { return w <= d ? w + 'x' + d : d + 'x' + w; }
  function selectionMatches(b) {
    const [w, d] = currentSize();
    const sh = shape();
    if (sh.id !== pieceId(b) || sh.h !== b.h || state.colorIdx !== b.ci) return false;
    if (sh.dirs === 4 && state.dir !== (b.dir || 0)) return false;
    return sh.dirs === 2 ? looseSize(w, d) === looseSize(b.w, b.d) : (w === b.w && d === b.d);
  }
  function partLabel(b) {
    const sh = shapeOf(b);
    const size = (sh.fixed && sh.size === 0) ? '' : (sh.dirs === 2 ? looseSize(b.w, b.d) : b.w + 'x' + b.d) + ' ';
    const name = sh.id === 'brick' ? '' : shapeName(sh) + ' ';
    return name + size + colorName(b.ci) + (sh.dirs === 4 ? ' ' + DIR_ARROW[b.dir || 0] : '');
  }

  // ---------- 放置 / 删除 / 撤销 ----------
  function place() {
    if (mode === 'baby') { placeBaby(); return; }
    if (mode === 'guided') { placeGuided(); return; }
    if (mode === 'level' && level && !levelPaletteAllows(shape().id)) { toast(T('这一关只能用面板上列出的零件')); playWarn(); return; }
    if (!hover) return;
    if (hover.dyn) {
      if (shape().id === 'ball') { const f = feederAt(lastMouse.x, lastMouse.y); if (f) { releaseMarbles([f]); return; } }   // 点在出球口上 = 从它那里放球
      spawn(shape().id, hover.x, hover.y, hover.z); return;
    }
    if (!hoverValid) { playWarn(); return; }
    const b = { ...hover };
    addBrick(b);
    animatePlace(b);
    syncBrickMeshes();
    playSnap(1, b.w * b.d * b.h);
    hover = pickFree(lastMouse.x, lastMouse.y);
    hoverValid = hover ? (hover.dyn || canPlace(hover)) : false;
    updateHoverVisual();
  }
  function placeGuided() {
    if (!hover) { setStatus(T('请把零件放到闪烁的高亮位置上'), true); playWarn(); return; }
    const b = hover.brick;
    if (!selectionMatches(b)) {
      guided.mistakes++;
      guided.combo = 0;
      setStatus(T('❌ 选错零件了！这里是 ') + partLabel(b), true);
      playWarn();
      renderStepPanel();
      return;
    }
    guided.combo = (guided.combo || 0) + 1;
    const nb = Object.assign({}, b, { color: COLORS[b.ci].hex });
    addBrick(nb, { slot: hover.slot });   // 按位置的朝向放
    animatePlace(nb);
    guided.placed.add(hover.slot);
    hover = null;
    syncBrickMeshes();
    renderSlots();
    playSnap(1.05, nb.w * nb.d * nb.h, guided.combo);
    if (guided.placed.size === guided.steps[guided.si].length) { stepDone(); return; }
    // 选中的零件这一步还用得上就保持不动，用完了才自动换下一种
    if (!guided.steps[guided.si].some((bb, ii) => !guided.placed.has(ii) && selectionMatches(bb))) selectNextPart();
    renderStepPanel();
    setStatus(T('✔ 放好了！') + (guided.combo >= 2 ? ' 🔥 ' + T('连击 x') + guided.combo : ''));
  }
  function stepDone() {
    guided.locked = true;
    if (guided.si + 1 === guided.steps.length) { finishGuided(); return; }
    playStepDone();
    setStatus(T('✅ 第 ') + (guided.si + 1) + T(' 步完成！'), false);
    setTimeout(() => {
      guided.si++;
      guided.placed.clear();
      guided.locked = false;
      renderSlots(); renderStepPanel(); renderPreview(); selectNextPart();
      setStatus('');
    }, 800);
  }
  function autoPlaceStep() {
    if (!guided || guided.locked) return;
    guided.steps[guided.si].forEach((b, i) => {
      if (guided.placed.has(i)) return;
      const nb = Object.assign({}, b, { color: COLORS[b.ci].hex });
      addBrick(nb, { slot: i });
      animatePlace(nb);
      guided.placed.add(i);
    });
    guided.auto = true;                     // 用过"帮我放"最多拿 1 星
    hover = null;
    syncBrickMeshes();
    renderSlots();
    playSnap(1.1, 8);
    stepDone();
  }
  function removeAt(clientX, clientY) {
    if (mode === 'guided') { toast(T('按步骤模式下不能删除，可用撤销')); playWarn(); return; }
    setRay(clientX, clientY);
    const eh = raycaster.intersectObjects(entityGroup.children, true);
    if (eh.length) {
      let o = eh[0].object;
      while (o.parent && o.parent !== entityGroup) o = o.parent;
      const i = entities.findIndex(e => e.mesh === o);
      if (i >= 0) { entityGroup.remove(entities[i].mesh); entities.splice(i, 1); playPop(); return; }
    }
    const hits = raycaster.intersectObjects(brickGroup.children, false);
    if (!hits.length) return;
    const i = brickIndexFromPoint(hits[0].point, hits[0].face ? hits[0].face.normal : null);
    if (i < 0) return;
    if (state.bricks[i].lock) { toast(T('这一块是关卡摆好的，不能拆')); playWarn(); return; }
    state.undo.push({ type: 'remove', brick: state.bricks[i], index: i });
    state.redo.length = 0;
    state.bricks.splice(i, 1);
    playPop();
    rebuildCells();
    syncBrickMeshes();
  }
  function undo() {
    const a = state.undo.pop();
    if (!a) { playWarn(); return toast(T('没有可撤销的操作')); }
    if (a.type === 'add') {
      // 按引用找这块积木：中途做过别的操作也不会删错
      const i = state.bricks.indexOf(a.brick);
      if (i >= 0) state.bricks.splice(i, 1);
      if (animatingSet.has(a.brick)) clearAnim();
      if (mode === 'guided' && guided && a.slot !== undefined) {
        guided.placed.delete(a.slot);
        renderSlots(); renderStepPanel(); selectNextPart();
      }
    } else if (a.type === 'move') {
      // 长按移动过：这块积木还在的话，放回原来的位置
      if (state.bricks.includes(a.brick)) Object.assign(a.brick, a.from);
    } else if (a.type === 'paint') {
      setBrickColor(a.brick, a.fromCi);
    } else {
      state.bricks.splice(a.index, 0, a.brick);
    }
    state.redo.push(a);
    playUndo();
    rebuildCells();
    syncBrickMeshes();
  }
  // 重做：把撤销掉的操作再做一遍（和撤销共用同一个操作栈，方向相反）
  function redo() {
    const a = state.redo.pop();
    if (!a) { playWarn(); return toast(T('没有可重做的操作')); }
    if (a.type === 'add') {
      state.bricks.push(a.brick);
    } else if (a.type === 'move') {
      if (state.bricks.includes(a.brick)) Object.assign(a.brick, a.to || a.from);
    } else if (a.type === 'paint') {
      setBrickColor(a.brick, a.toCi);
    } else {
      const i = state.bricks.indexOf(a.brick);
      if (i >= 0) state.bricks.splice(i, 1);
    }
    state.undo.push(a);
    playSnap(0.7, 1);
    rebuildCells();
    syncBrickMeshes();
  }
  // 给一块积木换色（涂色模式用）
  function setBrickColor(b, ci) {
    b.ci = ci;
    b.color = COLORS[ci].hex;
  }
  // 多色零件自带配色，涂色对它们无意义 → 直接提示，不假装成功
  const OWN_COLOR = new Set(['window', 'door', 'tree', 'flower', 'minifig', 'wheel', 'bush', 'trafficcone']);
  function paintAt(clientX, clientY) {
    if (mode === 'guided') { toast(T('按步骤模式下不能涂色')); playWarn(); return; }
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects(brickGroup.children, false);
    if (!hits.length) return;
    const i = brickIndexFromPoint(hits[0].point, hits[0].face ? hits[0].face.normal : null);
    if (i < 0) return;
    const b = state.bricks[i], ci = state.colorIdx;
    if (OWN_COLOR.has(pieceId(b))) { toast(T('这个零件有自己的配色，不能涂色')); return; }
    if (b.ci === ci) { toast(T('这块已经是这个颜色了')); return; }
    state.undo.push({ type: 'paint', brick: b, fromCi: b.ci, toCi: ci });
    state.redo.length = 0;
    setBrickColor(b, ci);
    playSnap(0.8, 2);
    syncBrickMeshes();
  }

  // ---------- 高度挑战（自由模式的小游戏） ----------
  let challenge = null;                        // { target, t0, done }
  const CHALLENGE_KEY = 'lego.challenge.best';
  const maxHeight = () => state.bricks.reduce((m, b) => Math.max(m, b.y + b.h), 0);
  function startChallenge() {
    if (mode !== 'free') { toast(T('先回到自由模式再挑战')); playWarn(); return; }
    const target = 12;
    askConfirm(T('高度挑战：清空底板，从零搭到 ') + target + T(' 层高。开始？')).then(ok => {
      if (!ok) return;
      setBricks([]);
      challenge = { target, t0: performance.now(), done: false };
      $('challengeBar').classList.remove('hidden');
      renderChallenge();
      playSnap(1, 1);
      toast(T('开始！搭到 ') + target + T(' 层'));
    });
  }
  function renderChallenge() {
    if (!challenge) { $('challengeBar').classList.add('hidden'); return; }
    const secs = (performance.now() - challenge.t0) / 1000;
    $('challengeBar').textContent = T('目标 ') + challenge.target + T(' 层 · 现在 ') + maxHeight()
      + T(' 层 · ') + secs.toFixed(1) + T(' 秒');
  }
  function checkChallenge() {
    if (!challenge || challenge.done) return;
    if (maxHeight() < challenge.target) { renderChallenge(); return; }
    challenge.done = true;
    const secs = (performance.now() - challenge.t0) / 1000;
    const stars = secs < 30 ? 3 : secs < 60 ? 2 : 1;
    const best = Number(localStorage.getItem(CHALLENGE_KEY) || 0);
    const record = !best || secs < best;
    if (record) localStorage.setItem(CHALLENGE_KEY, String(secs.toFixed(1)));
    toast(T('挑战完成 ') + secs.toFixed(1) + T(' 秒 ') + '★'.repeat(stars) + '☆'.repeat(3 - stars)
      + (record ? T(' 新纪录！') : ''));
    playSnap(3, 9);
    challenge = null;
    $('challengeBar').classList.add('hidden');
  }
  // ---------- 保存作品图片（截图） ----------
  function shoot() {
    renderer.render(scene, camera);           // 先画一帧，保证读到的是完整画面
    const url = renderer.domElement.toDataURL('image/png');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (isIOS) {
      // iOS Safari 不支持 <a download>：新窗口打开图片，长按即可存到相册
      const w = window.open('', '_blank');
      if (w) { w.document.write('<title>' + stamp + '</title><img src="' + url + '" style="max-width:100%">'); }
      toast(T('已打开图片，长按保存到相册'));
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lego-' + stamp + '.png';
    a.click();
    toast(T('已保存图片'));
  }

  // ---------- 分步搭建 ----------
  function makeSteps(bricks) {
    const byY = new Map();
    bricks.forEach(b => { if (!byY.has(b.y)) byY.set(b.y, []); byY.get(b.y).push(b); });
    const layers = [...byY.keys()].sort((a, b) => a - b).map(y => byY.get(y));
    const steps = [];
    let cur = [];
    for (const L of layers) {
      if (cur.length && cur.length + L.length > STEP_MAX && cur.length >= 4) { steps.push(cur); cur = []; }
      cur = cur.concat(L);
    }
    if (cur.length) steps.push(cur);
    if (steps.length > 1 && steps[steps.length - 1].length <= 2) {
      const last = steps.pop();
      steps[steps.length - 1] = steps[steps.length - 1].concat(last);
    }
    return steps;
  }
  function stepParts() {
    const map = new Map();
    guided.steps[guided.si].forEach((b, i) => {
      const k = partLabel(b);
      if (!map.has(k)) map.set(k, { b, total: 0, left: 0 });
      const p = map.get(k);
      p.total++;
      if (!guided.placed.has(i)) p.left++;
    });
    return [...map.values()];
  }
  function selectNextPart() {
    const next = stepParts().find(p => p.left > 0);
    if (next) selectPart(next.b);
  }
  function selectPart(b) {
    const sh = shapeOf(b);
    state.shapeIdx = SHAPES.indexOf(sh);
    if (sh.dirs === 4) {
      // 四向零件：长度方向跟着 dir 走，先把占地还原成"朝向 0"的基准尺寸
      const bw = (b.dir || 0) % 2 === 1 ? b.d : b.w, bd = (b.dir || 0) % 2 === 1 ? b.w : b.d;
      let i = SIZES.findIndex(([w, d]) => w === bw && d === bd);
      if (i < 0) i = SIZES.findIndex(([w, d]) => w === bd && d === bw);
      state.sizeIdx = Math.max(0, i);
    } else if (sh.dirs === 1) {
      state.sizeIdx = 0;
    } else {
      let i = SIZES.findIndex(([w, d]) => w === b.w && d === b.d);
      if (i >= 0) state.dir = 0;
      else { i = SIZES.findIndex(([w, d]) => w === b.d && d === b.w); state.dir = 1; }
      state.sizeIdx = Math.max(0, i);
    }
    if (sh.dirs === 4) state.dir = b.dir || 0;
    if (sh.dirs === 1) state.dir = 0;
    state.colorIdx = b.ci;
    renderPalette(); renderSizes(); renderShapes();
  }
  const SHAPE_HINT = {
    brick: '点底板放下', plate: '薄板，砖的三分之一厚', tile: '表面没有凸点的薄板，做地板、桌面、屋顶', slope: '按 R 或"转向"换方向，箭头=往下斜的那边', lattice: '铁艺格架梁：做塔架、铁桥，按 R 换方向',
    slide: '小球/小车会顺着滑下去', track: '铺在地上，上面放火车', arch: '下面有洞可以穿过',
    round: '圆砖：固定 1x1', roundplate: '圆板：固定 1x1 薄片', wheel: '立着的车轮：黑色轮胎 + 灰色轮毂；按 R 换朝向，让轮子对准要滚的方向',
    gear: '会自己慢慢转的齿轮：做风车、钟表、机械装饰',
    curved: '顶面圆滑的斜面，按 R 换朝向；适合做流线型的车头、屋顶', stairs: '2x2 的两级台阶，按 R 换朝向（高的一边在箭头尾部）',
    window: '固定 1 格宽、2 块砖高；按 R 转方向；白色窗框不跟随所选颜色', door: '固定 1 格宽、3 块砖高；按 R 转方向',
    ladder: '4 块砖高的梯子，按 R 转方向', tree: '固定 2x2；棕色树干、绿色树冠', flower: '固定 1x1 的小花', minifig: '4 块砖高的小人，按 R 转方向',
    jumper: '1x2 薄板，中间只有 1 个凸点：能卡在两个零件的中间位置上', cone: '圆锥：固定 1x1，1 块砖高',
    fence: '1x4 的矮栅栏，1 块砖高；按 R 转方向', grille: '1x2 光面板，表面有几条平行的条；按 R 旋转',
    flag: '旗子：固定 1x1，4 块砖高；按 R 转方向，旗面朝箭头指的那边', bush: '灌木：固定 1x1 的绿色圆球',
    trafficcone: '交通锥：固定 1x1，橙色锥体 + 白色条', rooftile: '1x2 薄板，表面是弧形；按 R 旋转',
    roundtile: '圆光面板：固定 1x1 的圆形薄片，中间有个孔', handle: '1x2 光面板，顶上带一个把手；按 R 旋转',
    feeder: '选中「球」再点它：朝箭头方向吐出一颗球（桌面也可按「放球」）', bumper: '球撞上会被用力弹开，放在弯道或尽头',
    domino: '被球撞倒会推倒下一张；按 R 让牌面正对球来的方向', target: '球滚到靶心就算命中：放彩带并计数',
    ball: '点底板放出来，会往下滚；选中球再点「出球口」= 从它那里发射', car: '点一下放出来，会沿斜面滑', cannon: '点任意积木发射炮弹砸飞它，点「复原」随时还原',
  };
  function selectShape(i) {
    state.shapeIdx = i;
    const sh = SHAPES[i];
    if (mode === 'free' || mode === 'level') toast(T(SHAPE_HINT[sh.id]) || shapeName(sh));
    $('shapeHint').textContent = T(SHAPE_HINT[sh.id]) || '';
    if (sh.size !== undefined) state.sizeIdx = sh.size;
    if (sh.dirs === 1) state.dir = 0;
    if (sh.dirs === 4) state.dir = 0;
    renderSizes(); renderShapes();
    if (mode === 'guided') { renderStepPanel(); updateHoverVisual(); }
  }

  function renderSlots() {
    clearGroup(slotGroup, { disposeMat: true });
    if (!guided) return;
    guided.steps[guided.si].forEach((b, i) => {
      if (guided.placed.has(i)) return;
      const mat = new THREE.MeshStandardMaterial({
        color: COLORS[b.ci].hex, transparent: true, opacity: 0.4, depthWrite: false,
        emissive: COLORS[b.ci].hex, emissiveIntensity: 0.15,
      });
      const m = meshOf(b, mat);
      m.userData.slot = i;
      slotGroup.add(m);
    });
    slotGroup.updateMatrixWorld(true);
  }
  function renderPreview() {
    clearGroup(previewGroup, { disposeMat: true });
    if (!guided || !guided.preview) return;
    for (let s = guided.si + 1; s < guided.steps.length; s++) {
      for (const b of guided.steps[s]) {
        const mat = new THREE.MeshStandardMaterial({ color: COLORS[b.ci].hex, transparent: true, opacity: 0.18, depthWrite: false });
        previewGroup.add(meshOf(b, mat));
      }
    }
    previewGroup.updateMatrixWorld(true);
  }
  function renderStepPanel() {
    if (!guided) return;
    $('stepName').textContent = modelName(guided.model);
    $('stepNum').textContent = T('第 ') + (guided.si + 1) + ' / ' + guided.steps.length + T(' 步');
    $('stepTime').textContent = fmtTime(guided.elapsed) + T('   失误 ') + guided.mistakes;
    const el = $('parts');
    el.innerHTML = '';
    stepParts().forEach(p => {
      const chip = document.createElement('div');
      chip.className = 'part' + (selectionMatches(p.b) ? ' active' : '') + (p.left === 0 ? ' done' : '');
      chip.innerHTML = '<span class="dot" style="background:' + hexCss(COLORS[p.b.ci].hex) + '"></span>' + partLabel(p.b) + ' ×' + p.left;
      el.appendChild(chip);
      chip.onclick = () => { selectPart(p.b); renderStepPanel(); updateHoverVisual(); };
    });
    const total = guided.steps.reduce((n, s) => n + s.length, 0);
    const done = guided.steps.slice(0, guided.si).reduce((n, s) => n + s.length, 0) + guided.placed.size;
    $('progBar').style.width = (done / total * 100) + '%';
    $('progText').textContent = T('总进度 ') + done + ' / ' + total + T(' 块');
  }
  function updateTimer() {
    if (!guided || guided.locked) return;
    guided.elapsed = Date.now() - guided.t0;
    $('stepTime').textContent = fmtTime(guided.elapsed) + T('   失误 ') + guided.mistakes;
  }

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch (e) { return {}; }
  }
  function startGuided(model) {
    setBricks([]);
    guided = {
      model,
      steps: makeSteps(model.bricks),
      si: 0, placed: new Set(), mistakes: 0, combo: 0, auto: false,
      t0: Date.now(), elapsed: 0, locked: false, preview: false, timer: null,
    };
    mode = 'guided';
    level = null;
    closeDrawer();
    document.body.classList.remove('level');
    $('levelPanel').classList.add('hidden');
    $('levelDone').classList.add('hidden');
    $('tab-level').classList.remove('active');
    document.body.classList.add('guided');
    $('tab-free').classList.remove('active');
    $('tab-guided').classList.add('active');
    $('stepPanel').classList.remove('hidden');
    $('picker').classList.add('hidden');
    $('result').classList.add('hidden');
    $('btn-preview').textContent = T('预览成品');
    frameBricks(model.bricks);
    hover = null;
    renderSlots(); renderPreview(); renderStepPanel(); selectNextPart();
    setStatus(T('点零件，再点高亮位置'));
    clearInterval(guided.timer);
    guided.timer = setInterval(updateTimer, 500);
  }
  function toFreeMode() {
    if (mode === 'free' && !guided) { $('picker').classList.add('hidden'); return; }
    if (guided) { clearInterval(guided.timer); guided = null; }
    baby = null;
    level = null;
    mode = 'free';
    document.body.classList.remove('guided', 'baby', 'level');
    $('levelPanel').classList.add('hidden');
    $('levelDone').classList.add('hidden');
    $('tab-level').classList.remove('active');
    $('babyPanel').classList.add('hidden');
    $('babyPicker').classList.add('hidden');
    $('babyDone').classList.add('hidden');
    $('tab-baby').classList.remove('active');
    selectShape(state.shapeIdx);
    $('tab-guided').classList.remove('active');
    $('tab-free').classList.add('active');
    $('stepPanel').classList.add('hidden');
    $('picker').classList.add('hidden');
    $('result').classList.add('hidden');
    clearGroup(slotGroup, { disposeMat: true }); clearGroup(previewGroup, { disposeMat: true });
    closeDrawer();
    hover = null;
    setStatus('');
    frameFree();
  }
  function finishGuided() {
    clearInterval(guided.timer);
    guided.elapsed = Date.now() - guided.t0;
    const g = guided;
    const stars = g.auto ? 1 : g.mistakes === 0 ? 3 : g.mistakes <= 3 ? 2 : 1;
    const prog = loadProgress();
    const prev = prog[g.model.id];
    prog[g.model.id] = {
      stars: Math.max(stars, prev ? prev.stars : 0),
      time: prev ? Math.min(prev.time, g.elapsed) : g.elapsed,
    };
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog)); } catch (e) { /* ignore */ }
    clearGroup(slotGroup, { disposeMat: true }); clearGroup(previewGroup, { disposeMat: true });
    if (sfxOn) fanfare();
    confetti();
    $('resStars').innerHTML = '★★★'.split('').map((s, i) => i < stars ? s : '<span class="off">★</span>').join('');
    $('resTitle').textContent = modelName(g.model) + T(' 搭好了！');
    $('resInfo').textContent = T('用时 ') + fmtTime(g.elapsed) + T('，失误 ') + g.mistakes + T(' 次')
      + (g.auto ? T('，用了"帮我放"') : '') + (stars === 3 ? T('，完美！') : T('，再来一次拿三星？'));
    $('result').classList.remove('hidden');
    setStatus('');
  }
  function openPicker() {
    const grid = $('modelGrid');
    grid.innerHTML = '';
    const prog = loadProgress();
    const catOrder = ['建筑', '地标', '交通', '动物', '自然', '游乐', '科幻'];
    const rank = c => { const i = catOrder.indexOf(c); return i < 0 ? 99 : i; };
    const cats = [...new Set(MODELS.map(m => m.cat))].sort((a, b) => rank(a) - rank(b));
    cats.forEach(cat => {
      const head = document.createElement('div');
      head.className = 'group-head';
      head.textContent = T(cat);
      grid.appendChild(head);
      MODELS.filter(m => m.cat === cat).forEach(m => {
        const card = document.createElement('div');
        card.className = 'card';
        const best = prog[m.id];
        card.innerHTML = '<img class="thumb" loading="lazy" alt="" src="thumbs/' + m.id + '.jpg" onerror="this.style.display=\'none\'"><h3>' + modelName(m) + '</h3>'
          + '<div class="meta">' + modelCat(m) + T(' · 难度 ') + '★'.repeat(m.diff) + '☆'.repeat(3 - m.diff) + '<br />' + m.bricks.length + T(' 块 · ') + makeSteps(m.bricks).length + T(' 步</div>')
          + '<div class="best">' + (best ? T('最佳 ') + '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) + ' ' + fmtTime(best.time) : T('还没搭过')) + '</div>';
        card.onclick = async () => {
          if (mode !== 'guided' && state.bricks.length && !(await askConfirm(T('开始搭模型会清空底板上的积木，继续？')))) return;
          startGuided(m);
        };
        grid.appendChild(card);
      });
    });
    $('picker').classList.remove('hidden');
  }

  // ---------- 弹珠闯关（关卡模式） ----------
  function loadLevelProgress() {
    try { const p = JSON.parse(localStorage.getItem(LEVELS_KEY) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; }
  }
  function saveLevelProgress(p) { try { localStorage.setItem(LEVELS_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ } }
  const levelL = (def, key) => (I18N.lang === 'en' ? def[key + 'En'] : def[key]);
  const levelUsed = () => (level ? state.bricks.length - level.def.fixed.length : 0);
  function levelPaletteAllows(id) { return !level || level.def.palette.includes(id); }
  function openLevelPicker() {
    const grid = $('levelGrid');
    grid.innerHTML = '';
    const prog = loadLevelProgress();
    const doneCount = LEVELS.filter(L => prog[L.id] && prog[L.id].stars).length;
    $('levelPickHead').textContent = T('选一关：用面板上的零件，把弹珠送进终点靶') + (doneCount ? T('（已通关 ') + doneCount + '/' + LEVELS.length + T('）') : '');
    LEVELS.forEach((def, i) => {
      const got = prog[def.id] || {};
      const card = document.createElement('div');
      card.className = 'card lvl-card';
      card.innerHTML = '<div class="lvl-no">' + (i + 1) + '</div><h3>' + levelL(def, 'name') + '</h3>'
        + '<div class="lvl-stars">' + '★★★'.split('').map((s, k) => k < (got.stars || 0) ? s : '<span class="off">★</span>').join('') + '</div>'
        + '<div class="meta">' + T('三星标准 ') + def.par + T(' 块') + (got.used ? T(' · 你最少用了 ') + got.used + T(' 块') : '') + '</div>';
      card.onclick = async () => {
        $('levelPicker').classList.add('hidden');
        if (mode !== 'level' && state.bricks.length && !(await askConfirm(T('进入关卡会清空底板上的积木，继续？')))) return;
        startLevel(i);
      };
      grid.appendChild(card);
    });
    $('levelPicker').classList.remove('hidden');
  }
  function startLevel(idx) {
    if (!LEVELS[idx]) return;
    if (guided) { clearInterval(guided.timer); guided = null; }
    baby = null;
    const def = LEVELS[idx];
    const fixed = def.fixed.map(b => Object.assign({}, b, { color: COLORS[b.ci].hex, lock: true }));
    level = { def, idx, solved: false, t0: performance.now(), hintUsed: 0, elapsed: 0, result: null };
    mode = 'level';
    document.body.classList.remove('guided', 'baby');
    document.body.classList.add('level');
    $('tab-free').classList.remove('active'); $('tab-guided').classList.remove('active'); $('tab-baby').classList.remove('active');
    $('tab-level').classList.add('active');
    $('stepPanel').classList.add('hidden'); $('picker').classList.add('hidden');
    $('result').classList.add('hidden'); $('levelDone').classList.add('hidden');
    $('levelPicker').classList.add('hidden');
    closeDrawer();
    setBricks(fixed);
    const first = def.start || def.palette[0];
    const si = SHAPES.findIndex(s => s.id === first);
    if (si >= 0) {
      const sh = SHAPES[si];
      state.shapeIdx = si;
      if (sh.size !== undefined) state.sizeIdx = sh.size;
      else if (!sh.fixed && !sh.dyn) state.sizeIdx = sizeIdxOf(2, 2);
      state.dir = 0;
    }
    $('levelPanel').classList.remove('hidden');
    renderLevelPanel(); renderSizes(); renderShapes();
    $('shapeHint').textContent = T(SHAPE_HINT[shape().id]) || '';
    frameBricks([...def.fixed, ...def.solution]);
    hover = null; updateHoverVisual();
    toast(T('第 ') + (idx + 1) + T(' 关「') + levelL(def, 'name') + T('」：看目标，动手搭'));
    playSnap(1, 2);
  }
  function tickLevelClock() {
    if (!level || level.solved) return;
    const secs = (performance.now() - level.t0) / 1000;
    $('levelTime').textContent = Math.floor(secs / 60) + ':' + String(Math.floor(secs % 60)).padStart(2, '0');
  }
  function renderLevelPanel() {
    if (!level) return;
    const def = level.def, used = levelUsed(), par = def.par;
    $('levelName').textContent = levelL(def, 'name');
    $('levelNo').textContent = '#' + (level.idx + 1) + ' / ' + LEVELS.length;
    $('levelGoal').textContent = levelL(def, 'goal');
    $('levelText').textContent = T('已用 ') + used + T(' 块 · 三星标准 ') + par + T(' 块') + (level.hintUsed ? T(' · 用过提示') : '');
    $('levelBar').style.width = Math.max(0, Math.min(100, par / Math.max(par, used) * 100)) + '%';
    $('levelBar').style.background = used <= par ? '#237841' : '#c4281b';
    const hasFeeder = state.bricks.some(b => pieceId(b) === 'feeder');
    $('btn-level-drop').classList.toggle('hidden', !hasFeeder || level.solved);
    $('btn-level-next').classList.toggle('hidden', !level.solved || level.idx >= LEVELS.length - 1);
    $('btn-level-hint').classList.toggle('hidden', level.solved);
  }
  function levelStars(used, hintUsed) {
    let s = used <= level.def.par ? 3 : used <= level.def.par + 2 ? 2 : 1;
    if (hintUsed) s = Math.min(s, 2);
    return s;
  }
  function levelTargetHit() {
    if (!level || level.solved) return;
    level.solved = true;
    level.elapsed = (performance.now() - level.t0) / 1000;
    const used = levelUsed();
    const stars = levelStars(used, level.hintUsed);
    const prog = loadLevelProgress();
    const prev = prog[level.def.id];
    prog[level.def.id] = { stars: Math.max(stars, prev ? prev.stars : 0), used: prev && prev.used <= used ? prev.used : used };
    saveLevelProgress(prog);
    level.result = { stars, used };
    confetti(); confetti();
    if (sfxOn) fanfare();
    const mm = Math.floor(level.elapsed / 60), ss = String(Math.floor(level.elapsed % 60)).padStart(2, '0');
    $('ldStars').innerHTML = '★★★'.split('').map((s, i) => i < stars ? s : '<span class="off">★</span>').join('');
    $('ldTitle').textContent = stars === 3 ? T('过关！完美！') : T('过关！');
    $('ldInfo').textContent = T('第 ') + (level.idx + 1) + T(' 关「') + levelL(level.def, 'name') + T('」· 用了 ') + used + T(' 块（三星标准 ') + level.def.par + T(' 块）· 用时 ') + mm + ':' + ss + (level.hintUsed ? T(' · 用过提示') : '');
    $('btn-ld-next').classList.toggle('hidden', level.idx >= LEVELS.length - 1);
    $('levelDone').classList.remove('hidden');
    renderLevelPanel();
  }
  function levelRestart() { if (level) startLevel(level.idx); }
  function levelNext() { if (level && level.idx + 1 < LEVELS.length) startLevel(level.idx + 1); else openLevelPicker(); }
  function levelHint() {
    if (!level || level.solved) return;
    const same = (a, c) => a.x === c.x && a.y === c.y && a.z === c.z && a.w === c.w && a.d === c.d && a.h === c.h && (a.shape || '') === (c.shape || '') && (a.dir || 0) === (c.dir || 0);
    const next = level.def.solution.find(s => !state.bricks.some(b => same(b, s)));
    if (!next) { toast(T('参考解的零件已经都在底板上了')); return; }
    const nb = Object.assign({}, next, { color: COLORS[next.ci].hex });
    addBrick(nb);
    animatePlace(nb);
    syncBrickMeshes();
    level.hintUsed++;
    playSnap(1, 4);
    toast(T('提示：帮你放了一块 ') + shapeName(shapeOf(nb)));
  }
  function applyLevelSolution() {
    if (!level) return 0;
    const same = (a, c) => a.x === c.x && a.y === c.y && a.z === c.z && a.w === c.w && a.d === c.d && a.h === c.h && (a.shape || '') === (c.shape || '');
    let n = 0;
    for (const s of level.def.solution) {
      if (state.bricks.some(b => same(b, s))) continue;
      addBrick(Object.assign({}, s, { color: COLORS[s.ci].hex })); n++;
    }
    syncBrickMeshes();
    return n;
  }

  // ---------- 自由模式：存档 / 示例 ----------
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state.bricks));
      toast(T('已保存 ') + state.bricks.length + T(' 块零件'));
    } catch (e) {
      toast(T('保存失败'));
    }
  }
  function isValidBrick(b) {
    if (!b || typeof b !== 'object') return false;
    const nums = ['x', 'y', 'z', 'w', 'd', 'h', 'ci'];
    if (!nums.every(k => Number.isInteger(b[k]))) return false;
    if (b.w < 1 || b.d < 1 || b.h < 1 || b.ci < 0 || b.ci >= COLORS.length) return false;
    if (b.x < -HALF || b.z < -HALF || b.x + b.w > HALF || b.z + b.d > HALF || b.y < 0 || b.y + b.h > MAX_Y) return false;
    return !!shapeOf(b);
  }
  function load() {
    let s;
    try { s = localStorage.getItem(SAVE_KEY); } catch (e) { s = null; }
    if (!s) return toast(T('没有存档'));
    try {
      const parsed = JSON.parse(s);
      if (!Array.isArray(parsed) || !parsed.every(isValidBrick)) return toast(T('存档格式无效'));
      setBricks(parsed.map(b => Object.assign({}, b, { color: COLORS[b.ci].hex })));
      toast(T('已读取 ') + state.bricks.length + T(' 块零件'));
    } catch (e) {
      toast(T('存档读取失败'));
    }
  }
  function clearAll() {
    if (!state.bricks.length && !entities.length) return toast(T('已经是空的'));
    askConfirm(T('确定清空所有零件？')).then(ok => { if (ok) { setBricks([]); toast(T('已清空')); } });
  }
  // 页面内的确认框（浏览器原生 confirm 会被拦截，点了没反应）
  function askConfirm(text) {
    return new Promise(resolve => {
      $('confirmText').textContent = text;
      $('confirmBox').classList.remove('hidden');
      const done = (ok) => { $('confirmBox').classList.add('hidden'); $('btn-confirm-ok').onclick = $('btn-confirm-no').onclick = null; resolve(ok); };
      $('btn-confirm-ok').onclick = () => done(true);
      $('btn-confirm-no').onclick = () => done(false);
    });
  }
  let demoIdx = MODELS.findIndex(x => x.id === 'villa');
  let demoModel = null;
  function buildDemo() {                 // 每点一下换一个模型当示例，全部轮流看
    const m = MODELS[demoIdx % MODELS.length];
    demoIdx++;
    setBricks(modelBricks(m));
    frameBricks(m.bricks);
    demoModel = m;
    $('btn-demo').textContent = T('示例：') + modelName(m) + ' ▸';
    toast(T('示例「') + modelName(m) + T('」已加载（') + m.bricks.length + T(' 块），再点一下换一个'));
  }
  // 这块零件底下有没有东西撑着（地面或别的零件）
  // 顶上没有凸点的零件：上面不能再插东西（和检查工具 tools/check-models.js 里的 NO_TOP 保持一致）
  const NO_TOP = new Set(['tile', 'grille', 'rooftile', 'roundtile', 'handle', 'fence', 'bush', 'trafficcone', 'tree', 'flower', 'minifig', 'wheel', 'ladder', 'flag', 'window', 'door']);
  // 按真实乐高：一块积木至少要有一半的凸点压在地面或下面的零件上，否则算悬空（1x1 的要压着它唯一的凸点）
  function isSupported(b) {
    let under = 0;
    const total = b.w * b.d;
    for (let x = 0; x < b.w; x++) for (let z = 0; z < b.d; z++) {
      if (b.y === 0) { under++; continue; }
      const j = state.cells.get(key(b.x + x, b.y - 1, b.z + z));   // 下面那块顶上必须有凸点（光面板、栅栏、植物、门窗等上面不能插东西）
      if (j !== undefined && !NO_TOP.has(pieceId(state.bricks[j]))) under++;
    }
    if (under >= 1) return true;   // 只要有一个凸点咬着就算接上（放宽：允许梁/平台悬挑）
    // 桁架梁/拱门/轨道/滑梯 可以"两头搭在柱子上"：真实乐高就是靠两端凸点咬合，
    // 中间悬空是结构的一部分（铁塔的横撑、桥面、过山车轨道都靠这个）
    if (SPAN_SHAPES.has(pieceId(b))) {
      const alongX = b.w >= b.d, n = alongX ? b.w : b.d, w2 = alongX ? b.d : b.w;
      let ends = 0;
      for (const e of [0, n - 1]) {
        let sup = 0;
        for (let k = 0; k < w2; k++) {
          const x = alongX ? b.x + e : b.x + k;
          const z = alongX ? b.z + k : b.z + e;
          if (b.y === 0) { sup++; continue; }
          const j = state.cells.get(key(x, b.y - 1, z));
          if (j !== undefined && !NO_TOP.has(pieceId(state.bricks[j]))) sup++;
        }
        if (sup > 0) ends++;
      }
      if (ends >= 2) return true;
      // 桁架梁只要端头侧面贴着别的零件就算装上（真实乐高的梁端就是这样咬在柱子上）
      for (const e of [0, n - 1]) for (let k = 0; k < w2; k++) {
        const x = alongX ? b.x + e : b.x + k, z = alongX ? b.z + k : b.z + e;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          for (let y = 0; y < b.h; y++) if (state.cells.has(key(x + dx, b.y + y, z + dz))) return true;
        }
      }
      return false;
    }
    return false;
  }


  // ---------- UI ----------
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 1600);
  }
  function renderPalette() {
    const el = $('colors');
    el.innerHTML = '';
    COLORS.forEach((c, i) => {
      const s = document.createElement('div');
      s.className = 'swatch' + (i === state.colorIdx ? ' active' : '');
      s.style.background = hexCss(c.hex);
      s.title = colorName(i);
      s.onclick = () => { state.colorIdx = i; renderPalette(); afterManualSelect(); };
      el.appendChild(s);
    });
  }
  function renderSizes() {
    const el = $('sizes');
    el.innerHTML = '';
    const sh = shape();
    // 砖/板/光面板：只列不重复的规格（横竖靠"旋转"切换）；当前选中的若是转了 90° 的那一项，换成等价的常规项
    if (sh.dirs !== 4 && state.sizeIdx >= SIZES_UNIQUE.length) {
      const want = looseSize(...SIZES[state.sizeIdx]);
      state.sizeIdx = SIZES_UNIQUE.findIndex(([w, d]) => looseSize(w, d) === want);
      state.sizeIdx = Math.max(0, state.sizeIdx);
    }
    const list = sh.dirs === 4 ? SIZES.map((_, i) => i) : SIZES_UNIQUE.map((_, i) => i);
    const [cw, cd] = currentSize();
    const sizeAllowed = (w, d) => !sh.minLen || (sh.dirs === 4 ? w >= sh.minLen : Math.max(w, d) >= sh.minLen);
    for (const i of list) {
      const [w, d] = SIZES[i];
      const allowed = sizeAllowed(w, d);
      const b = document.createElement('div');
      const active = i === state.sizeIdx;
      b.className = 'size' + (active ? ' active' : '') + (!allowed && !active ? ' disabled-item' : '');
      b.textContent = sh.dirs === 4 ? (active ? cw + 'x' + cd : w + 'x' + d) : looseSize(w, d);   // 砖/板不分横竖，统一写短边在前；有方向的零件按实际 w×d 写（2x4 和 4x2 是两种）
      b.onclick = () => { if (sh.dyn || sh.fixed || !allowed) return; state.sizeIdx = i; state.dir = 0; renderSizes(); afterManualSelect(); };
      el.appendChild(b);
    }
    el.classList.toggle('disabled', !!(sh.dyn || sh.fixed));
    $('btn-rotate').textContent = sh.dirs === 4 ? T('转向 ') + DIR_ARROW[state.dir] + ' (R)' : (sh.dirs === 1 || sh.dyn) ? T('— 不用转 —') : T('旋转 (R)');
  }
  function renderShapes() {
    const el = $('shapes');
    el.innerHTML = '';
    // 按分类分组显示（SHAPES 本身是按"砖 → 特殊件"排的，直接顺序渲染会把分类打散）
    const order = ['基础', '斜面件', '结构件', '能玩', '成品件'];
    const rank = s => { const i = order.indexOf(s.cat); return i < 0 ? 99 : i; };
    const list = SHAPES.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i);
    let lastCat = null;
    for (const { s, i } of list) {
      if (!levelPaletteAllows(s.id)) continue;
      if (s.cat !== lastCat) {
        lastCat = s.cat;
        const head = document.createElement('div');
        head.className = 'group-head';
        head.textContent = T(s.cat);
        el.appendChild(head);
      }
      const b = document.createElement('div');
      b.className = 'size' + (i === state.shapeIdx ? ' active' : '');
      b.textContent = shapeName(s);
      b.onclick = () => selectShape(i);
      el.appendChild(b);
    }
  }
  function afterManualSelect() {
    if (mode === 'guided') { renderStepPanel(); updateHoverVisual(); }
  }
  function rotate() {
    const sh = shape();
    if (sh.dyn || sh.dirs === 1) return;
    state.dir = sh.dirs === 4 ? (state.dir + 1) % 4 : (state.dir + 1) % 2;
    playRotate();
    renderSizes();
    afterManualSelect();
    if (mode === 'free' || mode === 'level') toast(sh.dirs === 4 ? T('朝向 ') + DIR_ARROW[state.dir] : (state.dir ? T('已旋转 90°') : T('已旋转回原方向')));
  }

  $('tab-free').onclick = toFreeMode;
  $('tab-guided').onclick = openPicker;
  $('tab-level').onclick = openLevelPicker;
  $('tab-baby').onclick = openBabyPicker;
  $('btn-level-close').onclick = () => $('levelPicker').classList.add('hidden');
  $('btn-level-restart').onclick = levelRestart;
  $('btn-level-hint').onclick = levelHint;
  $('btn-level-next').onclick = levelNext;
  $('btn-level-exit').onclick = toFreeMode;
  $('btn-level-drop').onclick = dropMarbles;
  $('btn-ld-again').onclick = () => { $('levelDone').classList.add('hidden'); levelRestart(); };
  $('btn-ld-next').onclick = () => { $('levelDone').classList.add('hidden'); levelNext(); };
  $('btn-ld-exit').onclick = () => { $('levelDone').classList.add('hidden'); toFreeMode(); };
  // 中 / EN 切换：翻译静态文字，再重画所有动态面板
  function applyLanguage() {
    I18N.applyDom();
    for (const el of document.querySelectorAll('.lang-toggle')) el.textContent = I18N.lang === 'en' ? '中文' : 'EN';
    renderPalette(); renderSizes(); renderShapes();
    $('shapeHint').textContent = T(SHAPE_HINT[shape().id]) || '';
    if (demoModel) $('btn-demo').textContent = T('示例：') + modelName(demoModel) + ' ▸';
    if (guided) renderStepPanel();
    if (guided && !$('result').classList.contains('hidden')) { $('resTitle').textContent = modelName(guided.model) + T(' 搭好了！'); }
    if (!$('picker').classList.contains('hidden')) openPicker();
    if (baby) { renderBabyPanel(); }
    if (!$('babyPicker').classList.contains('hidden')) openBabyPicker();
    if (level) renderLevelPanel();
    if (!$('levelPicker').classList.contains('hidden')) openLevelPicker();
    syncSfxBtn();
    syncSpinBtn();
  }
  function syncSfxBtn() {
    const b = $('btn-sfx'); if (!b) return;
    b.textContent = sfxOn ? T('🔊 音效') : T('🔇 静音');
    b.classList.toggle('gray', !sfxOn);
  }
  function syncSpinBtn() {
    const b = $('btn-spin'); if (!b) return;
    b.textContent = spinOn ? T('⏸ 停止展示') : T('🔄 展示');
    b.classList.toggle('gray', !spinOn);
    b.classList.toggle('blue', spinOn);
  }
  $('btn-sfx').onclick = () => {
    sfxOn = !sfxOn;
    try { localStorage.setItem(SFX_KEY, sfxOn ? '1' : '0'); } catch (e) {}
    syncSfxBtn();
    if (sfxOn) playSnap(0.9, 2);
    toast(sfxOn ? T('音效已开启') : T('音效已静音'));
  };
  $('btn-spin').onclick = () => {
    spinOn = !spinOn;
    syncSpinBtn();
    toast(spinOn ? T('已开启旋转展示') : T('已停止旋转展示'));
  };
  for (const el of document.querySelectorAll('.lang-toggle')) el.onclick = () => { I18N.setLang(I18N.lang === 'en' ? 'zh' : 'en'); applyLanguage(); };
  $('btn-pick-close').onclick = () => $('picker').classList.add('hidden');
  $('btn-models').onclick = openPicker;
  $('btn-rotate').onclick = rotate;
  $('btn-undo').onclick = undo;
  $('btn-redo').onclick = redo;
  // 涂色模式（桌面按钮 / 触屏按钮共用同一个开关状态）
  function setPaint(v) {
    paintMode = v;
    if (v) delMode = false;
    $('btn-del').classList.toggle('on', delMode);
    $('btn-paint').classList.toggle('on', paintMode);
    $('btn-paint-d').classList.toggle('on', paintMode);
    toast(paintMode ? T('涂色模式：点一块积木，换成当前颜色') : T('涂色模式已关闭'));
  }
  $('btn-paint').onclick = () => setPaint(!paintMode);
  $('btn-paint-d').onclick = () => setPaint(!paintMode);
  $('btn-redo-m').onclick = redo;
  $('btn-challenge').onclick = startChallenge;
  $('btn-shot').onclick = shoot;
  // 触屏底部工具栏（桌面端不显示）
  $('btn-drawer').onclick = () => {
    const open = document.body.classList.toggle('drawer-open');
    $('btn-drawer').classList.toggle('on', open);
  };
  $('btn-rotate-m').onclick = rotate;
  $('btn-undo-m').onclick = undo;
  // 「回到积木」：一键把镜头拉回底板中央（画面被平移/缩放到空白处时用）
  function resetView() {
    if (mode === 'guided' && guided) frameBricks(guided.model.bricks);
    else frameFree();
    toast(T('已回到积木'));
  }
  for (const id of ['btn-home', 'btn-home-d']) $(id).onclick = resetView;
  $('btn-del').onclick = () => {
    delMode = !delMode;
    if (delMode) setPaint(false);
    $('btn-del').classList.toggle('on', delMode);
    toast(delMode ? T('删除模式：点一下积木把它拿掉') : T('删除模式已关闭'));
  };
  $('btn-demo').onclick = buildDemo;
  $('btn-save').onclick = save;
  $('btn-load').onclick = load;
  $('btn-clear').onclick = clearAll;
  $('btn-restore').onclick = () => {
    if (!preBlastBricks) return;
    const restored = preBlastBricks.map(b => Object.assign({}, b));
    preBlastBricks = null;
    syncRestoreBtn();
    setBricks(restored);
    playStepDone();
    toast(T('已复原建筑'));
  };
  $('btn-restart').onclick = () => startGuided(guided.model);
  $('btn-auto').onclick = autoPlaceStep;
  $('btn-preview').onclick = () => { guided.preview = !guided.preview; $('btn-preview').textContent = guided.preview ? T('关闭预览') : T('预览成品'); renderPreview(); };
  $('btn-exit').onclick = toFreeMode;
  $('btn-again').onclick = openPicker;
  $('btn-keep').onclick = toFreeMode;

  // ---------- 输入 ----------
  const dom = renderer.domElement;
  const lastMouse = { x: 0, y: 0 };
  let dragging = false, panning = false, moved = 0, lx = 0, ly = 0;
  // 触屏：要同时跟踪每根手指，才能区分"单指拖动"和"双指捏合 / 平移"
  const touches = new Map();
  let pinch = null;
  // ---------- 长按拿起一块已有积木并移动（自由模式） ----------
  let pressTimer = 0;
  // 500ms = 手机系统通用的"长按"时长；太短会把点得稍慢的普通点按误判成长按
  function armLongPress() { clearTimeout(pressTimer); pressTimer = setTimeout(beginCarry, 500); }
  function beginCarry() {
    // 手指已经拖动过 / 在平移 / 不在自由模式 / 删除模式 → 不算长按
    if (moved > 8 || panning || carrying || (mode !== 'free' && mode !== 'level') || delMode) return;
    setRay(lastMouse.x, lastMouse.y);
    const hits = raycaster.intersectObjects(brickGroup.children, false);
    if (!hits.length) return;
    const idx = brickIndexFromPoint(hits[0].point, hits[0].face ? hits[0].face.normal : null);
    if (idx < 0) return;
    const b = state.bricks[idx];
    if (b.lock) { toast(T('这一块是关卡摆好的，不能拿走')); return; }
    carrying = { brick: b, from: { x: b.x, y: b.y, z: b.z } };
    state.bricks.splice(idx, 1);                  // 先从底板上拿起来：原位置空出来，也能用它自己的尺寸算新位置
    playPop();
    rebuildCells(); syncBrickMeshes();
    dragging = false; panning = false; moved = 999;   // 这次按压不再当成"拖动转视角"或"点击放零件"
    updateCarry(lastMouse.x, lastMouse.y);
    toast(T('已拿起积木，拖到新位置后松手'));
  }
  function updateCarry(x, y) {
    hover = carrying ? pickFree(x, y, carrying.brick) : null;
    hoverValid = hover ? canPlace(hover) : false;
    updateHoverVisual();
  }
  function putBrickBack(b) {
    state.bricks.push(b);
    cellsOf(b).forEach(([x, y, z]) => { state.cells.set(key(x, y, z), state.bricks.length - 1); noteCol(x, y, z); });
  }
  function dropCarried(cancelled) {
    const c = carrying; carrying = null;
    const ok = !cancelled && !!hover && hoverValid;
    if (ok) Object.assign(c.brick, { x: hover.x, y: hover.y, z: hover.z });   // 只改位置，形状/颜色/朝向都不变
    else Object.assign(c.brick, c.from);                                      // 放不下或被中断：回到原处
    putBrickBack(c.brick);
    if (ok) { state.undo.push({ type: 'move', brick: c.brick, from: c.from, to: { x: c.brick.x, y: c.brick.y, z: c.brick.z } }); state.redo.length = 0; animatePlace(c.brick); playSnap(1, c.brick.w * c.brick.d * c.brick.h); }
    else if (!cancelled) playWarn();
    rebuildCells(); syncBrickMeshes();
    hover = null; updateHoverVisual();
    if (!cancelled) toast(ok ? T('已移动') : T('这里放不下，已放回原处'));
    dragging = false; panning = false;
  }
  const closeDrawer = () => { document.body.classList.remove('drawer-open'); $('btn-drawer').classList.remove('on'); };
  function panBy(dx, dy) { panScreen(dx, dy); }   // 拖动多少像素，画面内容就跟着走多少（沿着屏幕平面）
  // 缩放锚点：屏幕坐标正下方"看得见的那个点"。
  // 优先取积木/小球表面上的点（鼠标指着高楼时，锚点就在楼顶，而不是楼底下的地面），
  // 其次取地面(y=0)上的点，再不行取与镜头目标点同高的平面上的点。指着天空（交点极远）时返回 null。
  const zoomPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const zoomPlaneHigh = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);   // 使用时设为 y = cam.target.y
  function screenToGround(x, y) {
    setRay(x, y);
    const hit = raycaster.intersectObjects([groundPlane, ...brickGroup.children, ...entityGroup.children], false)[0];
    if (hit) return hit.point.clone();
    zoomPlaneHigh.constant = -cam.target.y;
    for (const plane of [zoomPlane, zoomPlaneHigh]) {
      const q = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(plane, q) && q.distanceTo(camera.position) <= cam.r * 4) return q;
    }
    return null;
  }
  // 把世界点重新投影回屏幕坐标
  function toScreen(p) {
    const v = p.clone().project(camera);
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
  }
  // 按屏幕像素平移：内容在屏幕上移动 (dx, dy) 像素（手指往哪拖，画面就跟到哪）。
  // 横向 = 地面上的"屏幕右"方向；纵向 = 地面上"远离镜头"的方向，要除以 cos(phi)，
  // 因为镜头是俯视的，沿地面走 1 单位在屏幕上只显示 cos(phi)。
  // 沿着屏幕平面平移：左右 = 屏幕的右方，上下 = 屏幕的上方（俯视时上方就是"远离镜头的地面"，
  // 接近侧视时上方就是"升高"——所以高塔也能把视线从塔底移到塔顶）
  function panScreen(dx, dy) {
    const s = 2 * cam.r * Math.tan(camera.fov * Math.PI / 360) / window.innerHeight;   // 镜头距离处 1 像素对应的世界长度
    camera.updateMatrixWorld();
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
    const right = new THREE.Vector3().crossVectors(dir, UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();
    cam.target.addScaledVector(right, -dx * s).addScaledVector(up, dy * s);
  }
  // 让世界点 anchor 出现在屏幕 (sx, sy) 上：投影差多少就按屏幕像素平移多少，迭代几次收敛。
  // 用平移量修正而不是直接改 cam.target，这样不会连带改变旋转中心以外的量。
  function movePointToScreen(anchor, sx, sy) {
    for (let i = 0; i < 4; i++) {
      const s = toScreen(anchor);
      // 画面内容需要在屏幕上移动 (sx - s.x, sy - s.y)
      const dx = sx - s.x, dy = sy - s.y;
      if (Math.abs(dx) + Math.abs(dy) < 0.25) break;
      panScreen(dx, dy);
      updateCamera();
    }
  }
  // 双指手势结束（或只剩一根手指）：之后这根手指抬起不再当成"点击放零件"
  function endTouch(e) {
    touches.delete(e.pointerId);
    if (pinch) {
      if (touches.size < 2) pinch = null;
      dragging = false; panning = false; moved = 999;
      hover = null; updateHoverVisual();
      return true;
    }
    return false;
  }

  // 一有操作就唤醒声音：按下、点击、键盘都算（Safari 等浏览器要求声音必须在用户的操作里开启）
  const wakeAudio = () => { if (sfxOn) { try { ensureAudio(); } catch (e) {} } };
  dom.addEventListener('pointerdown', wakeAudio, { capture: true });
  window.addEventListener('click', wakeAudio, { capture: true });
  window.addEventListener('keydown', wakeAudio, { capture: true });
  dom.addEventListener('pointerdown', (e) => {
    lastMouse.x = e.clientX; lastMouse.y = e.clientY;   // 按下就记下位置：长按不移动时也要能按这个位置找积木
    if (e.pointerType === 'touch') {
      // isPrimary = 此刻没有别的手指按着 → 之前如果有手指的抬起事件被系统吞掉，这里顺手清掉残留记录，
      // 否则下一次点按会被误判成"第二根手指"（双指手势），导致放置和删除都没有反应
      if (e.isPrimary) touches.clear();
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      closeDrawer();
      if (touches.size >= 2) {
        // 第二根手指落下：取消单指的拖动 / 点击，改做双指手势
        dragging = false; panning = false; moved = 999;
        hover = null; updateHoverVisual();
        if (carrying) dropCarried(true);          // 拿着积木时又按下第二根手指：先把积木放回原处
        const [a, b] = [...touches.values()];
        pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
        return;
      }
      dragging = true; panning = false; moved = 0; lx = e.clientX; ly = e.clientY;
      armLongPress();
      return;
    }
    if (e.button === 0) {
      dragging = true; panning = e.shiftKey; moved = 0; lx = e.clientX; ly = e.clientY;
      if (!panning) armLongPress();
    } else if (e.button === 2) {
      removeAt(e.clientX, e.clientY);
      hover = null; updateHoverVisual();
    }
  });
  dom.addEventListener('pointermove', (e) => {
    lastMouse.x = e.clientX; lastMouse.y = e.clientY;
    if (e.pointerType === 'touch' && touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (carrying) { updateCarry(e.clientX, e.clientY); return; }     // 拿着积木：预览跟着手指走
    if (pinch && touches.size >= 2) {
      // 双指：两指间距变化 = 缩放，两指中点移动 = 平移
      const [a, b] = [...touches.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      // 缩放锚点：缩放前两指中点正下方的那块地面。缩放后把它挪回两指中点，
      // 这样"手指捏哪里就围着哪里缩放"，而不是围着屏幕正中的固定点。
      const anchor = pinch.anchor || (pinch.anchor = screenToGround(pinch.mx, pinch.my));
      cam.r *= pinch.dist / dist;
      panScreen(mx - pinch.mx, my - pinch.my);
      updateCamera();
      if (anchor) movePointToScreen(anchor, mx, my);
      pinch = { dist, mx, my, anchor };
      return;
    }
    if (dragging) {
      if (e.pointerType !== 'touch' && (e.buttons & 1) === 0) {
        clearTimeout(pressTimer);
        dragging = false; panning = false;
      } else {
        const dx = e.clientX - lx, dy = e.clientY - ly;
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 8) clearTimeout(pressTimer);       // 手指拖起来了：不再是长按
        lx = e.clientX; ly = e.clientY;
        if (panning) panBy(dx, dy);
        else {
          cam.theta -= dx * 0.008;
          cam.phi -= dy * 0.006;
        }
        updateCamera();
        hover = null; updateHoverVisual();
        return;
      }
    }
    hover = (mode === 'free' || mode === 'level') ? pickFree(e.clientX, e.clientY) : mode === 'baby' ? pickBaby(e.clientX, e.clientY) : pickGuided(e.clientX, e.clientY);
    hoverValid = hover ? (!!hover.dyn || !!hover.baby || canPlace(hover)) : false;
    updateHoverVisual();
  });
  window.addEventListener('pointerup', (e) => {
    clearTimeout(pressTimer);
    if (e.pointerType === 'touch') touches.delete(e.pointerId);   // 先注销这根手指，下面的提前返回不能跳过它（否则下一次按下会被当成双指）
    if (carrying) { dropCarried(e.target !== dom && e.pointerType !== 'touch'); return; }    // 拿着积木松手：放到预览的位置（放不下则回原处）
    if (e.pointerType === 'touch' && endTouch(e)) return;
    // 松开鼠标时按当前位置重新取一次目标：鼠标没动过（上一次放完后 hover 被清空）也要能放下
    if (e.button === 0 && dragging && !panning && moved < 14 && (e.target === dom || e.pointerType === 'touch')) {
      lastMouse.x = e.clientX; lastMouse.y = e.clientY;
      // 触屏删除模式：点一下 = 拿掉这块积木（对应桌面的右键）
      if (e.pointerType === 'touch' && delMode) {
        removeAt(e.clientX, e.clientY);
        dragging = false; panning = false;
        return;
      }
      // 涂色模式：点一下已有积木 = 换成当前颜色
      if (paintMode) {
        paintAt(e.clientX, e.clientY);
        dragging = false; panning = false;
        return;
      }
      hover = (mode === 'free' || mode === 'level') ? pickFree(e.clientX, e.clientY) : mode === 'baby' ? pickBaby(e.clientX, e.clientY) : pickGuided(e.clientX, e.clientY);
      hoverValid = hover ? (!!hover.dyn || !!hover.baby || canPlace(hover)) : false;
      updateHoverVisual();
      if (mode === 'guided' && guided && guided.locked) toast(T('稍等，正在进入下一步…'));
      else place();
    }
    dragging = false; panning = false;
  });
  // 浏览器接管了这次触摸（如来电、系统手势）：按取消处理，绝不当成点击
  window.addEventListener('pointercancel', (e) => {
    clearTimeout(pressTimer);
    if (carrying) dropCarried(true);
    if (e.pointerType === 'touch') endTouch(e);
    dragging = false; panning = false;
  });
  window.addEventListener('blur', () => {
    clearTimeout(pressTimer);
    if (carrying) dropCarried(true);
    keysDown.clear();
    touches.clear(); pinch = null; dragging = false; panning = false;
  });
  // iOS Safari 自己的页面捏合缩放
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  dom.addEventListener('pointerleave', () => { if (!dragging && !carrying) { hover = null; updateHoverVisual(); } });
  dom.addEventListener('contextmenu', (e) => e.preventDefault());
  // 滚轮缩放：围着鼠标指着的位置缩放（指着的那个点在屏幕上不动），而不是围着屏幕正中
  dom.addEventListener('wheel', (e) => {
    e.preventDefault();
    const anchor = screenToGround(e.clientX, e.clientY);
    const before = cam.r;
    cam.r *= e.deltaY > 0 ? 1.08 : 1 / 1.08;
    // 放大时注视点朝着鼠标指的那块积木挪（连同高度），这样对着塔底放大，旋转中心就会落到塔底，
    // 之后转视角、继续放大都是围着塔底转
    if (anchor && cam.r < before) cam.target.lerp(anchor, Math.min(0.8, 2 * (1 - cam.r / before)));
    updateCamera();
    if (anchor) movePointToScreen(anchor, e.clientX, e.clientY);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (mode === 'baby') return;
    if (['picker', 'result', 'babyPicker', 'confirmBox'].some(id => !$(id).classList.contains('hidden'))) return;
    const k = e.key.toLowerCase();
    keysDown.add(k);
    const hasCar = mode === 'free' && entities.some(en => en.type === 'car');
    if (hasCar && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (hasCar && k === ' ') {
      for (let idx = entities.length - 1; idx >= 0; idx--) {
        const car = entities[idx];
        if (car.type !== 'car') continue;
        const s0 = surfaceAt(car.pos.x, car.pos.z, car.pos.y - car.r + 0.15);
        if (s0 && car.pos.y - car.r <= s0.h + 0.12) car.vel.y = 8.5;
        playHorn();
        break;
      }
      return;
    }
    if (hasCar && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) return;
    if (k === 'r') rotate();
    else if ((e.ctrlKey || e.metaKey) && k === 'z' && e.shiftKey) { e.preventDefault(); redo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(); }
    else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
    else if (k === 'p') setPaint(!paintMode);
    else if (/^[0-9]$/.test(e.key)) {
      const sh = shape(), i = e.key === '0' ? 9 : parseInt(e.key, 10) - 1;
      if (i < SIZES.length && !(sh.dyn || sh.fixed)) {
        const [w, d] = SIZES[i];
        if (!sh.minLen || (sh.dirs === 4 ? w >= sh.minLen : Math.max(w, d) >= sh.minLen)) {
          state.sizeIdx = i; state.dir = 0; renderSizes(); afterManualSelect();
        }
      }
    } else if (k === 'h') { selectShape(state.shapeIdx === 1 ? 0 : 1); afterManualSelect(); }
  });
  window.addEventListener('keyup', (e) => { keysDown.delete(e.key.toLowerCase()); });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    fitFov();
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  window.addEventListener('error', (e) => { console.error(e.message); });

  // ---------- 主循环 ----------
  let lastT = 0;
  let spinOn = false;
  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    if (challenge) renderChallenge();          // 挑战计时显示，每帧刷一次（只改一行文字）
    if (level && !level.solved) tickLevelClock();
    for (const m of spinMeshes) {              // 齿轮自转
      const b = m.userData.brick;
      b.angle = (b.angle || 0) + dt * 1.4;
      m.rotation.y = b.angle;
    }
    if (spinOn && !dragging && !panning && !pinch && mode !== 'baby') {
      cam.theta += dt * 0.38;
      updateCamera();
    }
    if (animating.length) {
      let needSync = false;
      for (let i = animating.length - 1; i >= 0; i--) {
        const a = animating[i];
        a.t += dt;
        const p = Math.min(1, a.t / a.dur);
        const inv = 1 - p;
        a.mesh.position.y = a.targetY + 0.34 * inv * inv;
        const sq = Math.sin(p * Math.PI) * 0.05;
        a.mesh.scale.set(1 + sq, 1 - sq * 0.8, 1 + sq);
        if (p >= 1) {
          animGroup.remove(a.mesh);
          animatingSet.delete(a.brick);
          animating.splice(i, 1);
          needSync = true;
        }
      }
      if (needSync) syncBrickMeshes();
    }
    stepEntities(dt);
    stepMarbleBits(dt);                 // 多米诺倒下的动画与连锁
    // 模型模式：待放位置呼吸闪烁，鼠标悬停的那个更亮
    const pulse = 0.32 + 0.12 * Math.sin(t * 0.004);
    const hm = mode === 'guided' && hover ? hover.mesh : null;
    if (mode !== 'baby') for (const m of slotGroup.children) {
      m.material.opacity = m === hm ? 0.85 : pulse;
      m.material.emissiveIntensity = m === hm ? 0.6 : 0.15;
    }
    renderer.render(scene, camera);
  }

  // ---------- 宝宝模式：给 3-5 岁的填色玩法 ----------
  // 每张画是一个字符网格，一个字符 = 一块 1x1 薄板；'.' 是空的
  const BABY_COLORS = { r: 0, o: 1, y: 2, g: 3, b: 4, l: 5, p: 7, n: 8, w: 9, k: 10, e: 14, m: 19, t: 13 };
  const BABY_PICTURES = [
    { name: '爱心', emo: '❤️', grid: ['.rr..rr.', 'rrprrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'] },
    { name: '小星星', emo: '⭐', grid: ['....y....', '....y....', '.yyyyyyy.', '..yyyyy..', '...yyy...', '..yyyyy..', '.yy...yy.'] },
    { name: '小黄鸭', emo: '🦆', grid: ['....yyyy..', '...yyyyyy.', '...ykyyyoo', '...yyyyyoo', '.yyyyyyyy.', 'yyyyyyyyy.', 'yyyyyyyyy.', '.oo....oo.'] },
    { name: '小汽车', emo: '🚗', grid: ['...lllll..', '..lllllll.', 'rrrrrrrrrr', 'rrrrrrrrrr', '.kk....kk.'] },
    { name: '蝴蝶', emo: '🦋', grid: ['pp..k..pp', 'ppp.k.ppp', 'ppppkpppp', '.pppkppp.', 'ppppkpppp', 'ppp.k.ppp', 'pp..k..pp'] },
    { name: '小花', emo: '🌸', grid: ['.ppppp.', 'pppyppp', 'ppyoypp', 'pppyppp', '.ppppp.', '...g...', '..ggg..', '...g...'] },
    { name: '小鱼', emo: '🐟', grid: ['...ooooo.o', '..oooooo.oo', '.ookooooooo', '..oooooo.oo', '...ooooo.o'] },
    { name: '小房子', emo: '🏠', grid: ['...rr...', '..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'mmmmmmmm', 'mm.ln.mm', 'mm.ln.mm', 'mmmmnmmm'] },
    { name: '笑脸', emo: '😊', grid: ['..yyyy..', '.yyyyyy.', 'yykyykyy', 'yyyyyyyy', 'yyrrrryy', '.yyyyyy.', '..yyyy..'] },
    { name: '小树', emo: '🌳', grid: ['..ggg..', '.ggggg.', 'ggggggg', '.ggggg.', '..ggg..', '...n...', '...n...'] },
    { name: '西瓜', emo: '🍉', grid: ['..gggg..', '.gggggg.', 'ggerregg', 'geeeeeg', '.gwwwwg.', '..gggg..'] },
    { name: '彩虹', emo: '🌈', grid: ['..rrrr..', '.rooyybb.', 'roooyybbb', '.ooyybbb.', '..yybb..'] },
  ];
  const SFX_KEY = 'lego-builder-sfx';
  let sfxOn = true;
  try { sfxOn = localStorage.getItem(SFX_KEY) !== '0'; } catch (e) {}
  let audioCtx = null;
  let noiseBuf = null;
  let lastBounceSfx = 0;
  function ensureAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const len = Math.floor(audioCtx.sampleRate * 0.08);
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function tone(freq, dur, when, type) {
    try {
      const ctx = ensureAudio();
      const t = ctx.currentTime + (when || 0);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* 没声音也不影响玩 */ }
  }
  // 备用的"嗒"声：用 <audio> 播放一段现场合成的 wav。个别浏览器（主要是 Safari）在某些情况下不让 WebAudio 出声，
  // 这时 ctx.state 不是 running，就改走这条路
  let snapWavUrl = null, snapAudioEl = null;
  function mediaSnap(vol = 1) {
    if (!snapWavUrl) {
      const sr = 22050, n = Math.floor(sr * 0.1), d = new Int16Array(n);
      let prev = 0, ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, raw = Math.random() * 2 - 1, hp = raw - prev; prev = raw;      // 高通噪声 = 清脆的碰撞
        let v = t < 0.045 ? hp * 0.9 * Math.exp(-t / 0.014) : 0;
        if (t < 0.09) { ph += 2 * Math.PI * (430 - (430 - 150) * Math.min(1, t / 0.06)) / sr; v += Math.sin(ph) * 0.5 * Math.exp(-t / 0.03); }
        if (t >= 0.015) v += Math.sin(2 * Math.PI * 1300 * t) * 0.3 * Math.exp(-(t - 0.015) / 0.02);
        d[i] = Math.max(-1, Math.min(1, v * vol)) * 32767;
      }
      const buf = new ArrayBuffer(44 + n * 2), u = new DataView(buf), w = (o, v) => u.setUint16(o, v, true), l = (o, v) => u.setUint32(o, v, true);
      u.setUint8(0, 82); u.setUint8(1, 73); u.setUint8(2, 70); u.setUint8(3, 70); l(4, 36 + n * 2); u.setUint8(8, 87); u.setUint8(9, 65); u.setUint8(10, 86); u.setUint8(11, 69);
      u.setUint8(12, 102); u.setUint8(13, 109); u.setUint8(14, 116); u.setUint8(15, 32); l(16, 16); w(20, 1); w(22, 1); l(24, sr); l(28, sr * 2); w(32, 2); w(34, 16);
      u.setUint8(36, 100); u.setUint8(37, 97); u.setUint8(38, 116); u.setUint8(39, 97); l(40, n * 2);
      for (let i = 0; i < n; i++) w(44 + i * 2, d[i] & 0xffff);
      let bin = ''; const bytes = new Uint8Array(buf); for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      snapWavUrl = 'data:audio/wav;base64,' + btoa(bin);
    }
    if (!snapAudioEl) snapAudioEl = new Audio();
    snapAudioEl.volume = Math.max(0.05, Math.min(1, 0.9 * vol));
    snapAudioEl.src = snapWavUrl;
    const pr = snapAudioEl.play(); if (pr && pr.catch) pr.catch(() => {});
  }
  function playSnap(vol = 1, cells = 4, combo = 0) {
    if (!sfxOn) return;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime;
      if (ctx.state !== 'running') { mediaSnap(vol); return; }   // WebAudio 没醒：改用 <audio> 播
      const comboMul = combo > 1 ? Math.pow(1.06, Math.min(combo - 1, 8)) : 1;
      const pitch = (0.94 + Math.random() * 0.12) * (cells > 12 ? 0.86 : cells <= 2 ? 1.12 : 1) * comboMul;
      // 1) 清脆的 ABS 塑料碰撞瞬态噪声（约 35 毫秒）
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 2300 * pitch; flt.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.55 * vol, t + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      src.connect(flt); flt.connect(ng); ng.connect(ctx.destination);
      src.start(t); src.stop(t + 0.045);
      // 2) 实心底座闷响（频率抬高一些，笔记本的小喇叭也听得见）
      const o1 = ctx.createOscillator(), g1 = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(430 * pitch, t);
      o1.frequency.exponentialRampToValueAtTime(150 * pitch, t + 0.06);
      g1.gain.setValueAtTime(0.0001, t); g1.gain.exponentialRampToValueAtTime(0.42 * vol, t + 0.003); g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o1.connect(g1); g1.connect(ctx.destination); o1.start(t); o1.stop(t + 0.09);
      // 3) 凸点扣合的"咔哒"（约 60 毫秒）
      const o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(1700 * pitch, t + 0.015);
      o2.frequency.exponentialRampToValueAtTime(900 * pitch, t + 0.06);
      g2.gain.setValueAtTime(0.0001, t + 0.015); g2.gain.exponentialRampToValueAtTime(0.3 * vol, t + 0.018); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      o2.connect(g2); g2.connect(ctx.destination); o2.start(t + 0.015); o2.stop(t + 0.085);
    } catch (e) {}
  }
  function playPop() {
    if (!sfxOn) return;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(560, t + 0.055);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.07);
    } catch (e) {}
  }
  function playRotate() {
    if (!sfxOn) return;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(980, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.022);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.03);
    } catch (e) {}
  }
  function playUndo() {
    if (!sfxOn) return;
    tone(540, 0.05, 0, 'triangle'); tone(390, 0.07, 0.035, 'triangle');
  }
  function playWarn() {
    if (!sfxOn) return;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(195, t); o.frequency.exponentialRampToValueAtTime(115, t + 0.065);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.075);
    } catch (e) {}
  }
  function playSpawn() {
    if (!sfxOn) return;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(340, t); o.frequency.exponentialRampToValueAtTime(760, t + 0.07);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.085);
    } catch (e) {}
  }
  function playBounce(speed) {
    if (!sfxOn || speed < 1.2) return;
    const now = performance.now();
    if (now - lastBounceSfx < 75) return;
    lastBounceSfx = now;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime, v = Math.min(0.15, speed * 0.015);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.03);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.04);
    } catch (e) {}
  }
  function playStepDone() {
    if (!sfxOn) return;
    tone(659, 0.14, 0, 'triangle'); tone(880, 0.16, 0.07, 'triangle'); tone(1175, 0.24, 0.14, 'triangle');
  }
  function playCannon() {
    if (!sfxOn) return;
    try {
      const ctx = ensureAudio(), t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
    } catch (e) {}
  }
  function playSmash(n) {
    if (!sfxOn) return;
    const count = Math.min(5, n);
    for (let i = 0; i < count; i++) {
      setTimeout(() => playSnap(0.65, 2 + (i % 3) * 4), i * 32);
    }
  }
  function playHorn() {
    if (!sfxOn) return;
    tone(523, 0.08, 0, 'triangle'); tone(659, 0.11, 0.09, 'triangle');
  }
  const ding = () => { tone(880, 0.25, 0, 'triangle'); tone(1320, 0.3, 0.08, 'triangle'); };
  const boop = () => tone(220, 0.25, 0, 'square');
  const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, i * 0.13, 'triangle'));
  function say(text) {
    try { const u = new SpeechSynthesisUtterance(T(text)); u.lang = I18N.lang === 'en' ? 'en-US' : 'zh-CN'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* 不支持就算了 */ }
  }
  function confetti() {
    const colors = ['#e63946', '#f5cd2f', '#2a9d8f', '#457b9d', '#f08ebc', '#a5ca18'];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (2 + Math.random() * 1.5) + 's';
      c.style.animationDelay = (Math.random() * 0.6) + 's';
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4500);
    }
  }
  function openBabyPicker() {
    const grid = $('babyGrid');
    grid.innerHTML = '';
    BABY_PICTURES.forEach((pic, i) => {
      const card = document.createElement('div');
      card.className = 'card baby';
      card.innerHTML = '<div class="emo">' + pic.emo + '</div><h3>' + picName(pic) + '</h3>';
      card.onclick = async () => {
        if (mode !== 'baby' && state.bricks.length && !(await askConfirm(T('宝宝模式会清空底板上的积木，继续？')))) return;
        startBaby(i);
      };
      grid.appendChild(card);
    });
    $('babyPicker').classList.remove('hidden');
  }
  function startBaby(idx) {
    if (guided) { clearInterval(guided.timer); guided = null; }
    setBricks([]);
    const pic = BABY_PICTURES[idx % BABY_PICTURES.length];
    const h = pic.grid.length, w = Math.max(...pic.grid.map(r => r.length));
    const cells = [];
    pic.grid.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === '.') return;
      cells.push({ x: c - Math.floor(w / 2), z: r - Math.floor(h / 2), ci: BABY_COLORS[ch], done: false });
    }));
    baby = { idx: idx % BABY_PICTURES.length, pic, cells, sel: null };
    mode = 'baby';
    closeDrawer();
    document.body.classList.add('baby');
    document.body.classList.remove('guided');
    for (const id of ['tab-free', 'tab-guided']) $(id).classList.remove('active');
    $('tab-baby').classList.add('active');
    for (const id of ['stepPanel', 'picker', 'result', 'babyPicker', 'babyDone']) $(id).classList.add('hidden');
    $('babyPanel').classList.remove('hidden');
    hover = null;
    // 相机：正对画面，稍微俯视，让格子大一点
    cam.theta = Math.PI / 4; cam.phi = Math.PI / 3.2; cam.target.set(0, 0.3, 0);
    cam.r = Math.max(w, h) * 1.45 + 6;
    updateCamera();
    renderBabyPanel();
    renderBabySlots();
    $('babyHint').textContent = T('先点一个颜色，再点一样颜色的格子！');
  }
  function renderBabyPanel() {
    const el = $('babyColors');
    el.innerHTML = '';
    [...new Set(baby.cells.map(c => c.ci))].forEach(ci => {
      const d = document.createElement('div');
      d.className = 'bcolor' + (baby.sel === ci ? ' active' : '');
      d.style.background = hexCss(COLORS[ci].hex);
      d.title = COLORS[ci].name;
      d.onclick = () => { baby.sel = ci; renderBabyPanel(); tone(600 + ci * 40, 0.12); say(COLORS[ci].name); $('babyHint').textContent = T('现在点一个') + colorName(ci) + T('的格子！'); };
      el.appendChild(d);
    });
    $('babyPanel').querySelector('h1').textContent = '🎨 ' + baby.pic.emo + ' ' + picName(baby.pic);
  }
  function renderBabySlots() {
    clearGroup(slotGroup, { disposeMat: true });
    baby.cells.forEach((c, i) => {
      if (c.done) return;
      const mat = new THREE.MeshStandardMaterial({ color: COLORS[c.ci].hex, transparent: true, opacity: 0.22, depthWrite: false });
      const m = meshOf({ w: 1, d: 1, h: 1 }, mat);
      m.position.set(c.x + 0.5, 0, c.z + 0.5);
      m.userData.slot = i;
      slotGroup.add(m);
    });
    slotGroup.updateMatrixWorld(true);
  }
  function pickBaby(clientX, clientY) {
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects(slotGroup.children, false);
    if (!hits.length) return null;
    const i = hits[0].object.userData.slot;
    return { baby: true, slot: i, cell: baby.cells[i], mesh: hits[0].object };
  }
  function updateBabyHighlight() {
    for (const m of slotGroup.children) m.material.opacity = (hover && hover.mesh === m) ? 0.6 : 0.22;
  }
  function placeBaby() {
    if (!hover) return;
    const c = hover.cell;
    if (baby.sel === null) { $('babyHint').textContent = T('先点上面一个颜色，再点格子～'); boop(); return; }
    if (baby.sel !== c.ci) {
      $('babyHint').textContent = T('颜色不对哦，找一找') + colorName(c.ci) + T('～');
      boop();
      const m = hover.mesh; m.scale.set(1.3, 1.3, 1.3); setTimeout(() => m.scale.set(1, 1, 1), 180);
      return;
    }
    c.done = true;
    addBrick({ x: c.x, y: 0, z: c.z, w: 1, d: 1, h: 1, ci: c.ci, color: COLORS[c.ci].hex, shape: 'plate', dir: 0 });
    syncBrickMeshes();
    hover = null;
    ding();
    const left = baby.cells.filter(x => !x.done).length;
    if (left === 0) { finishBaby(); return; }
    $('babyHint').textContent = T('真棒！还剩 ') + left + T(' 块');
    if (left % 5 === 0) say('真棒');
  }
  function finishBaby() {
    clearGroup(slotGroup, { disposeMat: true });
    fanfare(); confetti(); say('太棒了！你填完啦！');
    $('babyHint').textContent = T('全部填完啦！');
    setTimeout(() => $('babyDone').classList.remove('hidden'), 600);
  }
  $('btn-baby-close').onclick = () => {
    $('babyPicker').classList.add('hidden');
    if (mode !== 'baby') { $('tab-baby').classList.remove('active'); $(guided ? 'tab-guided' : 'tab-free').classList.add('active'); }
  };
  $('btn-baby-next').onclick = () => startBaby(baby.idx + 1);
  $('btn-baby-exit').onclick = toFreeMode;
  $('btn-baby-again').onclick = () => { $('babyDone').classList.add('hidden'); startBaby(baby.idx); };
  $('btn-baby-new').onclick = () => { $('babyDone').classList.add('hidden'); startBaby(baby.idx + 1); };
  $('btn-baby-free').onclick = toFreeMode;

  // 调试/自动化测试用句柄
  window.__lego = { COLORS, MODELS: window.LEGO_MODELS, state, cam, camera, scene, renderer, sun, entities, spawn, surfaceAt, pieceGeometry, setBricks, rebuildCells, addBrick, syncBrickMeshes, startChallenge, redo, undo, guided: () => guided, mode: () => mode, canPlace, startGuided, toFreeMode, stepParts, selectionMatches, makeSteps, stepEntities,
    pickGuidedAt: (x, y) => pickGuided(x, y), releaseMarbles, dropMarbles, marbleHits: () => marbleHitsTotal, dominoes, pieceId,  isSupported, buildDemo, startBaby, baby: () => baby, askConfirm, showModel: (m) => { setBricks(modelBricks(m)); frameBricks(m.bricks); },
    LEVELS, startLevel, openLevelPicker, level: () => level, levelHint, applyLevelSolution, levelUsed, selectShape, SHAPES };

  for (const el of document.querySelectorAll('.lang-toggle')) el.textContent = I18N.lang === 'en' ? '中文' : 'EN';
  I18N.applyDom();
  renderPalette();
  renderSizes();
  renderShapes();
  syncSfxBtn();
  syncSpinBtn();
  $('shapeHint').textContent = T(SHAPE_HINT.brick);
  syncBrickMeshes();
  buildDemo();
  loop(0);
})();
