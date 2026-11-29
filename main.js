// 乐高搭建工坊 —— 纯浏览器 3D 积木沙盒
// 坐标：1 单位 = 1 个凸点(stud)间距；y 以"板"(plate)计，1 块标准砖 = 3 板高。
(function () {
  const PLATE_H = 0.4;      // 一块板的世界高度
  const GAP = 0.06;         // 砖与砖之间的缝
  const GRID = 32;          // 底板 32x32
  const HALF = GRID / 2;
  const MAX_Y = 60;         // 最高 60 板

  const COLORS = [
    { name: '红', hex: 0xc4281b }, { name: '橙', hex: 0xd67923 }, { name: '黄', hex: 0xf5cd2f },
    { name: '绿', hex: 0x237841 }, { name: '蓝', hex: 0x0d69ab }, { name: '浅蓝', hex: 0x6fb7e0 },
    { name: '紫', hex: 0x8d5ba6 }, { name: '粉', hex: 0xf08ebc }, { name: '棕', hex: 0x7b5a2d },
    { name: '白', hex: 0xf4f4f4 }, { name: '黑', hex: 0x1b1b1b }, { name: '灰', hex: 0x9ba19d },
    { name: '深灰', hex: 0x5b6770 }, { name: '米', hex: 0xdec69c }, { name: '青柠', hex: 0xa5ca18 },
    { name: '深蓝', hex: 0x1e3a5f },
  ];
  const SIZES = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [4, 4]];
  const HEIGHTS = [{ name: '砖 (厚)', h: 3 }, { name: '板 (薄)', h: 1 }];

  const $ = (id) => document.getElementById(id);
  const key = (x, y, z) => x + ',' + y + ',' + z;

  // ---------- 状态 ----------
  const state = {
    bricks: [],          // {x, y, z, w, d, h, color}
    cells: new Map(),    // "x,y,z" -> 砖的序号
    colorIdx: 4,
    sizeIdx: 7,          // 默认 2x4
    heightIdx: 0,
    rot: false,          // 是否旋转 90°
    undo: [],
  };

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
    state.bricks.forEach((b, i) => cellsOf(b).forEach(([x, y, z]) => state.cells.set(key(x, y, z), i)));
  }

  // ---------- 场景 ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 70, 160);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
  const cam = { theta: Math.PI / 4, phi: Math.PI / 3.6, r: 36, target: new THREE.Vector3(0, 6, 0) };
  function updateCamera() {
    cam.phi = Math.max(0.12, Math.min(Math.PI / 2 - 0.03, cam.phi));
    cam.r = Math.max(5, Math.min(100, cam.r));
    const sp = Math.sin(cam.phi);
    camera.position.set(
      cam.target.x + cam.r * sp * Math.sin(cam.theta),
      cam.target.y + cam.r * Math.cos(cam.phi),
      cam.target.z + cam.r * sp * Math.cos(cam.theta));
    camera.lookAt(cam.target);
  }
  updateCamera();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b8e4e, 0.8));
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.5);
  sun.position.set(25, 45, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 140 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // 草地 + 底板 + 底板凸点
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshLambertMaterial({ color: 0x7cb35a }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.3;
  ground.receiveShadow = true;
  scene.add(ground);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0x237841, roughness: 0.6 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(GRID, 0.3, GRID), plateMat);
  plate.position.y = -0.15;
  plate.receiveShadow = true;
  scene.add(plate);

  const studGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 20);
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

  // 不可见的拾取平面（底板顶面）
  const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(GRID, GRID), new THREE.MeshBasicMaterial());
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.visible = false;
  scene.add(groundPlane);

  // ---------- 积木几何（按尺寸缓存，合并成一个 BufferGeometry） ----------
  const geoCache = new Map();
  function brickGeometry(w, d, h) {
    const gk = w + 'x' + d + 'x' + h;
    if (geoCache.has(gk)) return geoCache.get(gk);
    const H = h * PLATE_H;
    const parts = [];
    const body = new THREE.BoxGeometry(w - GAP, H - GAP, d - GAP);
    body.translate(0, H / 2, 0);
    parts.push(body);
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) {
      const s = new THREE.CylinderGeometry(0.3, 0.3, 0.18, 18);
      s.translate((i - (w - 1) / 2), H + 0.09 - GAP / 2, (j - (d - 1) / 2));
      parts.push(s);
    }
    const pos = [], nor = [], idx = [];
    let base = 0;
    parts.forEach(p => {
      const pa = p.attributes.position.array, na = p.attributes.normal.array;
      for (let i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); }
      const ia = p.index.array;
      for (let i = 0; i < ia.length; i++) idx.push(ia[i] + base);
      base += p.attributes.position.count;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    geoCache.set(gk, g);
    return g;
  }
  const matCache = new Map();
  function brickMaterial(hex) {
    if (!matCache.has(hex)) matCache.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35, metalness: 0.05 }));
    return matCache.get(hex);
  }

  const brickGroup = new THREE.Group();
  scene.add(brickGroup);
  function syncBrickMeshes() {
    brickGroup.clear();
    state.bricks.forEach((b, i) => {
      const m = new THREE.Mesh(brickGeometry(b.w, b.d, b.h), brickMaterial(b.color));
      m.position.set(b.x + b.w / 2, b.y * PLATE_H, b.z + b.d / 2);
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.index = i;
      brickGroup.add(m);
    });
    $('count').textContent = state.bricks.length;
  }

  // ---------- 幽灵预览 ----------
  const ghostOk = new THREE.MeshStandardMaterial({ color: 0x44ff66, transparent: true, opacity: 0.45, depthWrite: false });
  const ghostBad = new THREE.MeshStandardMaterial({ color: 0xff3344, transparent: true, opacity: 0.45, depthWrite: false });
  let ghost = null;
  let hover = null;
  let hoverValid = false;

  function currentSize() {
    const [w, d] = SIZES[state.sizeIdx];
    return state.rot ? [d, w] : [w, d];
  }

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function setRay(clientX, clientY) {
    mouse.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
  }

  function pick(clientX, clientY) {
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects([groundPlane, ...brickGroup.children], false);
    if (!hits.length) return null;
    const hit = hits[0];
    const [w, d] = currentSize();
    const h = HEIGHTS[state.heightIdx].h;
    const p = hit.point.clone();
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    let y;
    if (hit.object === groundPlane) {
      y = 0;
    } else {
      const b = state.bricks[hit.object.userData.index];
      if (n.y > 0.5) {
        y = b.y + b.h;                       // 放在它顶上
      } else {
        p.addScaledVector(n, 0.5);           // 贴在它侧面
        y = b.y;
      }
    }
    let x = Math.round(p.x - w / 2);
    let z = Math.round(p.z - d / 2);
    x = Math.max(-HALF, Math.min(HALF - w, x));
    z = Math.max(-HALF, Math.min(HALF - d, z));
    return { x, y, z, w, d, h, color: COLORS[state.colorIdx].hex };
  }

  function updateGhost() {
    if (ghost) { scene.remove(ghost); ghost = null; }
    if (!hover) return;
    ghost = new THREE.Mesh(brickGeometry(hover.w, hover.d, hover.h), hoverValid ? ghostOk : ghostBad);
    ghost.position.set(hover.x + hover.w / 2, hover.y * PLATE_H, hover.z + hover.d / 2);
    scene.add(ghost);
    const st = $('status');
    st.className = hoverValid ? '' : 'bad';
    st.textContent = hoverValid ? '' : '❌ 这里放不下（重叠或越界）';
  }

  // ---------- 放置 / 删除 / 撤销 ----------
  function place() {
    if (!hover || !hoverValid) return;
    state.bricks.push({ ...hover });
    cellsOf(hover).forEach(([x, y, z]) => state.cells.set(key(x, y, z), state.bricks.length - 1));
    state.undo.push({ type: 'add' });
    syncBrickMeshes();
    hover = pick(lastMouse.x, lastMouse.y);
    hoverValid = hover ? canPlace(hover) : false;
    updateGhost();
  }
  function removeAt(clientX, clientY) {
    setRay(clientX, clientY);
    const hits = raycaster.intersectObjects(brickGroup.children, false);
    if (!hits.length) return;
    const i = hits[0].object.userData.index;
    state.undo.push({ type: 'remove', brick: state.bricks[i], index: i });
    state.bricks.splice(i, 1);
    rebuildCells();
    syncBrickMeshes();
  }
  function undo() {
    const a = state.undo.pop();
    if (!a) return toast('没有可撤销的操作');
    if (a.type === 'add') state.bricks.pop();
    else state.bricks.splice(a.index, 0, a.brick);
    rebuildCells();
    syncBrickMeshes();
  }

  // ---------- 存档 ----------
  const SAVE_KEY = 'lego-builder-save';
  function save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state.bricks));
    toast('已保存 ' + state.bricks.length + ' 块积木');
  }
  function load() {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return toast('没有存档');
    state.bricks = JSON.parse(s);
    state.undo = [];
    rebuildCells();
    syncBrickMeshes();
    toast('已读取 ' + state.bricks.length + ' 块积木');
  }
  function clearAll() {
    if (!state.bricks.length) return toast('已经是空的');
    if (!confirm('确定清空所有积木？')) return;
    state.bricks = [];
    state.undo = [];
    rebuildCells();
    syncBrickMeshes();
    toast('已清空');
  }

  // ---------- 示例：小房子 ----------
  function demoHouse() {
    const bricks = [];
    const C = (i) => COLORS[i].hex;
    const add = (x, y, z, w, d, h, ci) => bricks.push({ x, y, z, w, d, h, color: C(ci) });
    const W = 10, D = 8, LAYERS = 7;
    const ox = -5, oz = -5;                       // 房子摆在底板中间

    // 沿某个方向砌一层墙：cells 是这一层要盖的格子；open 是要留空的格子
    // 相邻两格合并成一块 2 格砖；奇数层先放一块 1 格砖再开始配对 → 上下层错缝
    function wall(cells, open, y, place, stagger) {
      const free = cells.filter(c => !open.has(c));
      const runs = [];
      let cur = null, prev = null;
      for (const c of free) {
        const pairable = !stagger || c !== free[0];
        if (cur && pairable && c === prev + 1 && cur.length < 2) cur.push(c); else { cur = [c]; runs.push(cur); }
        prev = c;
      }
      for (const r of runs) place(r[0], r.length, y);
    }

    // 门窗洞口：门(x4-5, 第0-1层) 窗(第3-4层)
    const doorX = new Set([4, 5]);
    const winFront = new Set([4, 5]);
    const winBack = new Set([2, 3, 6, 7]);
    const winSide = new Set([3, 4]);

    for (let L = 0; L < LAYERS; L++) {
      const y = L * 3;
      const odd = L % 2 === 1;
      const xs = []; for (let i = 0; i < W; i++) xs.push(i);
      const zs = []; for (let i = 1; i < D - 1; i++) zs.push(i);
      // 前墙 z=0：中间一个窗
      let open = new Set();
      if (L >= 3 && L <= 4) winFront.forEach(v => open.add(v));
      wall(xs, open, y, (a, len, yy) => add(ox + a, yy, oz + 0, len, 1, 3, 13), odd);
      // 后墙 z=D-1：门在下面两层，窗在上面
      open = new Set();
      if (L <= 1) doorX.forEach(v => open.add(v));
      if (L >= 3 && L <= 4) winBack.forEach(v => open.add(v));
      wall(xs, open, y, (a, len, yy) => add(ox + a, yy, oz + D - 1, len, 1, 3, 13), odd);
      // 左右墙 x=0 / x=W-1
      open = new Set();
      if (L >= 3 && L <= 4) winSide.forEach(v => open.add(v));
      wall(zs, open, y, (a, len, yy) => add(ox + 0, yy, oz + a, 1, len, 3, 13), odd);
      wall(zs, open, y, (a, len, yy) => add(ox + W - 1, yy, oz + a, 1, len, 3, 13), odd);
    }
    // 门 & 窗（用有色砖填上）
    add(ox + 4, 0, oz + D - 1, 2, 1, 6, 7);      // 门（朝向镜头）
    add(ox + 4, 9, oz + 0, 2, 1, 6, 5);          // 前窗
    add(ox + 2, 9, oz + D - 1, 2, 1, 6, 5);      // 后窗
    add(ox + 6, 9, oz + D - 1, 2, 1, 6, 5);
    add(ox + 0, 9, oz + 3, 1, 2, 6, 5);          // 侧窗
    add(ox + W - 1, 9, oz + 3, 1, 2, 6, 5);

    // 人字屋顶（阶梯式），红色，5 层
    const roofY = LAYERS * 3;
    for (let i = 0; i < 5; i++) {
      const z0 = -1 + i, d = D + 2 - 2 * i;
      for (let k = 0; k < 3; k++) add(ox - 1 + k * 4, roofY + i * 3, oz + z0, 4, d, 3, 0);
    }
    // 烟囱（深灰）：2x2 立在屋脊上，再盖一块薄板
    const chimX = ox + 8, chimZ = oz + 3, chimY = roofY + 15;
    for (let i = 0; i < 4; i++) add(chimX, chimY + i * 3, chimZ, 2, 2, 3, 11);
    add(chimX, chimY + 12, chimZ, 2, 2, 1, 11);

    // 门前小路（灰色薄板）
    for (let i = 1; i <= 3; i++) add(ox + 4, 0, oz + D - 1 + i, 2, 1, 1, 11);

    state.bricks = bricks;
    state.undo = [];
    rebuildCells();
    syncBrickMeshes();
    toast('示例小房子已加载（' + bricks.length + ' 块）');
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
      s.style.background = '#' + c.hex.toString(16).padStart(6, '0');
      s.title = c.name;
      s.onclick = () => { state.colorIdx = i; renderPalette(); };
      el.appendChild(s);
    });
  }
  function renderSizes() {
    const el = $('sizes');
    el.innerHTML = '';
    SIZES.forEach(([w, d], i) => {
      const b = document.createElement('div');
      b.className = 'size' + (i === state.sizeIdx ? ' active' : '');
      b.textContent = w + 'x' + d;
      b.onclick = () => { state.sizeIdx = i; state.rot = false; renderSizes(); };
      el.appendChild(b);
    });
  }
  function renderHeights() {
    const el = $('heights');
    el.innerHTML = '';
    HEIGHTS.forEach((hh, i) => {
      const b = document.createElement('div');
      b.className = 'size' + (i === state.heightIdx ? ' active' : '');
      b.textContent = hh.name;
      b.onclick = () => { state.heightIdx = i; renderHeights(); };
      el.appendChild(b);
    });
  }
  function rotate() {
    state.rot = !state.rot;
    toast(state.rot ? '已旋转 90°' : '已旋转回原方向');
  }

  $('btn-rotate').onclick = rotate;
  $('btn-undo').onclick = undo;
  $('btn-demo').onclick = demoHouse;
  $('btn-save').onclick = save;
  $('btn-load').onclick = load;
  $('btn-clear').onclick = clearAll;

  // ---------- 输入 ----------
  const dom = renderer.domElement;
  const lastMouse = { x: 0, y: 0 };
  let dragging = false, panning = false, moved = 0, lx = 0, ly = 0;

  dom.addEventListener('pointerdown', (e) => {
    if (e.button === 0) {
      dragging = true; panning = e.shiftKey; moved = 0; lx = e.clientX; ly = e.clientY;
    } else if (e.button === 2) {
      removeAt(e.clientX, e.clientY);
    }
  });
  dom.addEventListener('pointermove', (e) => {
    lastMouse.x = e.clientX; lastMouse.y = e.clientY;
    if (dragging) {
      const dx = e.clientX - lx, dy = e.clientY - ly;
      moved += Math.abs(dx) + Math.abs(dy);
      lx = e.clientX; ly = e.clientY;
      if (panning) {
        const s = cam.r * 0.0025;
        const fx = Math.cos(cam.theta), fz = -Math.sin(cam.theta);
        cam.target.x -= (dx * fz + dy * fx) * s;
        cam.target.z -= (dx * fx + dy * fz) * s;
      } else {
        cam.theta -= dx * 0.008;
        cam.phi -= dy * 0.006;
      }
      updateCamera();
      hover = null;
      updateGhost();
      return;
    }
    hover = pick(e.clientX, e.clientY);
    hoverValid = hover ? canPlace(hover) : false;
    updateGhost();
  });
  dom.addEventListener('pointerup', (e) => {
    if (e.button === 0 && dragging && !panning && moved < 6) place();
    dragging = false; panning = false;
  });
  dom.addEventListener('pointerleave', () => { hover = null; updateGhost(); $('status').textContent = ''; });
  dom.addEventListener('contextmenu', (e) => e.preventDefault());
  dom.addEventListener('wheel', (e) => { e.preventDefault(); cam.r *= e.deltaY > 0 ? 1.1 : 0.9; updateCamera(); }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') rotate();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (/^[1-9]$/.test(e.key)) { const i = parseInt(e.key) - 1; if (i < SIZES.length) { state.sizeIdx = i; state.rot = false; renderSizes(); } }
    else if (e.key === '0') { state.sizeIdx = 9; state.rot = false; renderSizes(); }
    else if (e.key.toLowerCase() === 'h') { state.heightIdx = (state.heightIdx + 1) % HEIGHTS.length; renderHeights(); }
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- 启动 ----------
  function loop() {
    requestAnimationFrame(loop);
    renderer.render(scene, camera);
  }
  // 调试/自动化测试用句柄
  window.__lego = { state, cam, camera, canPlace, syncBrickMeshes };

  renderPalette();
  renderSizes();
  renderHeights();
  syncBrickMeshes();
  loop();
  demoHouse();
})();
