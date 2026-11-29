// 乐高搭建工坊 —— 纯浏览器 3D 积木沙盒 + 分步搭建模型
// 坐标：1 单位 = 1 个凸点(stud)间距；y 以"板"(plate)计，1 块标准砖 = 3 板高。
(function () {
  const PLATE_H = 0.4;
  const GAP = 0.06;
  const GRID = 32;
  const HALF = GRID / 2;
  const MAX_Y = 60;
  const STEP_MAX = 12;          // 分步时每步最多多少块（单层超了也不拆）

  const COLORS = [
    { name: '红', hex: 0xc4281b }, { name: '橙', hex: 0xd67923 }, { name: '黄', hex: 0xf5cd2f },
    { name: '绿', hex: 0x237841 }, { name: '蓝', hex: 0x0d69ab }, { name: '浅蓝', hex: 0x6fb7e0 },
    { name: '紫', hex: 0x8d5ba6 }, { name: '粉', hex: 0xf08ebc }, { name: '棕', hex: 0x7b5a2d },
    { name: '白', hex: 0xf4f4f4 }, { name: '黑', hex: 0x1b1b1b }, { name: '灰', hex: 0x9ba19d },
    { name: '深灰', hex: 0x5b6770 }, { name: '米', hex: 0xdec69c }, { name: '青柠', hex: 0xa5ca18 },
    { name: '深蓝', hex: 0x1e3a5f },
  ];
  const SIZES = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8], [4, 4], [4, 6], [4, 8]];
  const HEIGHTS = [{ name: '砖 (厚)', h: 3 }, { name: '板 (薄)', h: 1 }];
  const SAVE_KEY = 'lego-builder-save';
  const PROGRESS_KEY = 'lego-builder-progress';
  const MODELS = window.LEGO_MODELS;

  const $ = (id) => document.getElementById(id);
  const key = (x, y, z) => x + ',' + y + ',' + z;
  const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const hexCss = (hex) => '#' + hex.toString(16).padStart(6, '0');

  // ---------- 状态 ----------
  const state = {
    bricks: [],          // {x, y, z, w, d, h, color}
    cells: new Map(),    // "x,y,z" -> 砖的序号
    colorIdx: 4,
    sizeIdx: 7,          // 2x4
    heightIdx: 0,
    rot: false,
    undo: [],
  };
  let mode = 'free';     // 'free' | 'guided'
  let guided = null;     // 搭建模型模式的状态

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
  function addBrick(b, undoExtra) {
    state.bricks.push(b);
    cellsOf(b).forEach(([x, y, z]) => state.cells.set(key(x, y, z), state.bricks.length - 1));
    state.undo.push(Object.assign({ type: 'add' }, undoExtra));
  }
  function setBricks(bricks) {
    state.bricks = bricks;
    state.undo = [];
    rebuildCells();
    syncBrickMeshes();
  }
  const modelBricks = (m) => m.bricks.map(b => ({ x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, color: COLORS[b.ci].hex }));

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
    camera.updateMatrixWorld(true);
  }
  function frameFree() { cam.theta = Math.PI / 4; cam.phi = Math.PI / 3.6; cam.r = 36; cam.target.set(0, 6, 0); updateCamera(); }
  function frameBricks(bricks) {
    const xs = bricks.map(b => [b.x, b.x + b.w]), zs = bricks.map(b => [b.z, b.z + b.d]);
    const maxY = Math.max(...bricks.map(b => (b.y + b.h) * PLATE_H));
    const w = Math.max(...xs.map(v => v[1])) - Math.min(...xs.map(v => v[0]));
    const d = Math.max(...zs.map(v => v[1])) - Math.min(...zs.map(v => v[0]));
    cam.theta = Math.PI / 4; cam.phi = Math.PI / 3.6;
    // 顶部有步骤面板挡着，所以把视点抬高、让模型落在画面下半部分
    cam.target.set(0, maxY * 0.9 + 2.5, 0);
    cam.r = Math.max(w, d) * 1.15 + maxY * 1.2 + 8;
    updateCamera();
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
  function meshOf(b, x, y, z, mat) {
    const m = new THREE.Mesh(brickGeometry(b.w, b.d, b.h), mat);
    m.position.set(x, y, z);
    return m;
  }

  const brickGroup = new THREE.Group();
  const slotGroup = new THREE.Group();      // 模型模式：本步待放的高亮位置
  const previewGroup = new THREE.Group();   // 模型模式：后续步骤的半透明预览
  scene.add(brickGroup, slotGroup, previewGroup);

  function syncBrickMeshes() {
    brickGroup.clear();
    state.bricks.forEach((b, i) => {
      const m = meshOf(b, b.x + b.w / 2, b.y * PLATE_H, b.z + b.d / 2, brickMaterial(b.color));
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.index = i;
      brickGroup.add(m);
    });
    brickGroup.updateMatrixWorld(true);
    $('count').textContent = state.bricks.length;
  }

  // ---------- 自由模式：幽灵预览 ----------
  const ghostOk = new THREE.MeshStandardMaterial({ color: 0x44ff66, transparent: true, opacity: 0.45, depthWrite: false });
  const ghostBad = new THREE.MeshStandardMaterial({ color: 0xff3344, transparent: true, opacity: 0.45, depthWrite: false });
  let ghost = null;
  let hover = null;        // 自由模式：预览积木数据；模型模式：{slot, brick, mesh}
  let hoverValid = false;

  function currentSize() {
    const [w, d] = SIZES[state.sizeIdx];
    return state.rot ? [d, w] : [w, d];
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

  function pickFree(clientX, clientY) {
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
    if (mode === 'free') {
      if (ghost) { scene.remove(ghost); ghost = null; }
      if (!hover) { setStatus(''); return; }
      ghost = new THREE.Mesh(brickGeometry(hover.w, hover.d, hover.h), hoverValid ? ghostOk : ghostBad);
      ghost.position.set(hover.x + hover.w / 2, hover.y * PLATE_H, hover.z + hover.d / 2);
      scene.add(ghost);
      setStatus(hoverValid ? '' : '❌ 这里放不下（重叠或越界）', !hoverValid);
      return;
    }
    // 模型模式：高亮/呼吸闪烁在主循环里做，这里只更新提示文字
    if (!hover) { setStatus(''); return; }
    const b = hover.brick;
    const ok = selectionMatches(b);
    setStatus(ok ? '✔ 点击放下 ' + partLabel(b) : '这里需要 ' + partLabel(b) + '，点左侧零件选中它', !ok);
  }
  function selectionMatches(b) {
    const [w, d] = currentSize();
    return w === b.w && d === b.d && HEIGHTS[state.heightIdx].h === b.h && state.colorIdx === b.ci;
  }
  function partLabel(b) {
    return b.w + 'x' + b.d + ' ' + COLORS[b.ci].name + (b.h === 1 ? ' 板' : '');
  }

  // ---------- 放置 / 删除 / 撤销 ----------
  function place() {
    if (mode === 'guided') { placeGuided(); return; }
    if (!hover || !hoverValid) return;
    addBrick({ ...hover });
    syncBrickMeshes();
    hover = pickFree(lastMouse.x, lastMouse.y);
    hoverValid = hover ? canPlace(hover) : false;
    updateHoverVisual();
  }
  function placeGuided() {
    if (!hover) { setStatus('请把积木放到闪烁的高亮位置上', true); return; }
    const b = hover.brick;
    if (!selectionMatches(b)) {
      guided.mistakes++;
      setStatus('❌ 选错零件了！这里是 ' + partLabel(b), true);
      renderStepPanel();
      return;
    }
    addBrick({ x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, color: COLORS[b.ci].hex }, { slot: hover.slot });
    guided.placed.add(hover.slot);
    hover = null;
    syncBrickMeshes();
    renderSlots();
    if (guided.placed.size === guided.steps[guided.si].length) { stepDone(); return; }
    selectNextPart();
    renderStepPanel();
    setStatus('✔ 放好了！');
  }
  function stepDone() {
    guided.locked = true;
    if (guided.si + 1 === guided.steps.length) { finishGuided(); return; }
    setStatus('✅ 第 ' + (guided.si + 1) + ' 步完成！', false);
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
      addBrick({ x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, color: COLORS[b.ci].hex }, { slot: i });
      guided.placed.add(i);
    });
    guided.auto = true;                     // 用过"帮我放"最多拿 1 星
    hover = null;
    syncBrickMeshes();
    renderSlots();
    stepDone();
  }
  function removeAt(clientX, clientY) {
    if (mode === 'guided') { toast('按步骤模式下不能删除，可用撤销'); return; }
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
    if (a.type === 'add') {
      state.bricks.pop();
      if (mode === 'guided' && guided && a.slot !== undefined) {
        guided.placed.delete(a.slot);
        renderSlots(); renderStepPanel(); selectNextPart();
      }
    } else {
      state.bricks.splice(a.index, 0, a.brick);
    }
    rebuildCells();
    syncBrickMeshes();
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
    // 最后只剩一两块的话并进上一步，免得出现"一步放一块"
    if (steps.length > 1 && steps[steps.length - 1].length <= 2) {
      const last = steps.pop();
      steps[steps.length - 1] = steps[steps.length - 1].concat(last);
    }
    return steps;
  }
  function stepParts() {
    // 本步各种零件：{b, total, left(还没放的)}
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
    let i = SIZES.findIndex(([w, d]) => w === b.w && d === b.d);
    if (i >= 0) state.rot = false;
    else { i = SIZES.findIndex(([w, d]) => w === b.d && d === b.w); state.rot = true; }
    state.sizeIdx = i;
    state.heightIdx = HEIGHTS.findIndex(hh => hh.h === b.h);
    state.colorIdx = b.ci;
    renderPalette(); renderSizes(); renderHeights();
  }

  function renderSlots() {
    slotGroup.clear();
    if (!guided) return;
    guided.steps[guided.si].forEach((b, i) => {
      if (guided.placed.has(i)) return;
      const mat = new THREE.MeshStandardMaterial({
        color: COLORS[b.ci].hex, transparent: true, opacity: 0.4, depthWrite: false,
        emissive: COLORS[b.ci].hex, emissiveIntensity: 0.15,
      });
      const m = meshOf(b, b.x + b.w / 2, b.y * PLATE_H, b.z + b.d / 2, mat);
      m.userData.slot = i;
      slotGroup.add(m);
    });
    slotGroup.updateMatrixWorld(true);
  }
  function renderPreview() {
    previewGroup.clear();
    if (!guided || !guided.preview) return;
    for (let s = guided.si + 1; s < guided.steps.length; s++) {
      for (const b of guided.steps[s]) {
        const mat = new THREE.MeshStandardMaterial({ color: COLORS[b.ci].hex, transparent: true, opacity: 0.18, depthWrite: false });
        previewGroup.add(meshOf(b, b.x + b.w / 2, b.y * PLATE_H, b.z + b.d / 2, mat));
      }
    }
    previewGroup.updateMatrixWorld(true);
  }
  function renderStepPanel() {
    if (!guided) return;
    $('stepName').textContent = guided.model.name;
    $('stepNum').textContent = '第 ' + (guided.si + 1) + ' / ' + guided.steps.length + ' 步';
    $('stepTime').textContent = fmtTime(guided.elapsed) + '   失误 ' + guided.mistakes;
    const el = $('parts');
    el.innerHTML = '';
    stepParts().forEach(p => {
      const chip = document.createElement('div');
      chip.className = 'part' + (selectionMatches(p.b) ? ' active' : '') + (p.left === 0 ? ' done' : '');
      chip.innerHTML = '<span class="dot" style="background:' + hexCss(COLORS[p.b.ci].hex) + '"></span>' + partLabel(p.b) + ' ×' + p.left;
      chip.onclick = () => { selectPart(p.b); renderStepPanel(); updateHoverVisual(); };
      el.appendChild(chip);
    });
    const total = guided.steps.reduce((n, s) => n + s.length, 0);
    const done = guided.steps.slice(0, guided.si).reduce((n, s) => n + s.length, 0) + guided.placed.size;
    $('progBar').style.width = (done / total * 100) + '%';
    $('progText').textContent = '总进度 ' + done + ' / ' + total + ' 块';
  }
  function updateTimer() {
    if (!guided || guided.locked) return;
    guided.elapsed = Date.now() - guided.t0;
    $('stepTime').textContent = fmtTime(guided.elapsed) + '   失误 ' + guided.mistakes;
  }

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch (e) { return {}; }
  }
  function startGuided(model) {
    setBricks([]);
    guided = {
      model,
      steps: makeSteps(model.bricks),
      si: 0, placed: new Set(), mistakes: 0, auto: false,
      t0: Date.now(), elapsed: 0, locked: false, preview: false, timer: null,
    };
    mode = 'guided';
    document.body.classList.add('guided');
    $('tab-free').classList.remove('active');
    $('tab-guided').classList.add('active');
    $('stepPanel').classList.remove('hidden');
    $('picker').classList.add('hidden');
    $('result').classList.add('hidden');
    $('btn-preview').textContent = '预览成品';
    frameBricks(model.bricks);
    hover = null;
    renderSlots(); renderPreview(); renderStepPanel(); selectNextPart();
    setStatus('点零件，再点高亮位置');
    clearInterval(guided.timer);
    guided.timer = setInterval(updateTimer, 500);
  }
  function toFreeMode() {
    if (mode === 'free' && !guided) { $('picker').classList.add('hidden'); return; }
    if (guided) { clearInterval(guided.timer); guided = null; }
    mode = 'free';
    document.body.classList.remove('guided');
    $('tab-guided').classList.remove('active');
    $('tab-free').classList.add('active');
    $('stepPanel').classList.add('hidden');
    $('picker').classList.add('hidden');
    $('result').classList.add('hidden');
    slotGroup.clear(); previewGroup.clear();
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
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog));
    slotGroup.clear(); previewGroup.clear();
    $('resStars').innerHTML = '★★★'.split('').map((s, i) => i < stars ? s : '<span class="off">★</span>').join('');
    $('resTitle').textContent = g.model.name + ' 搭好了！';
    $('resInfo').textContent = '用时 ' + fmtTime(g.elapsed) + '，失误 ' + g.mistakes + ' 次'
      + (g.auto ? '，用了"帮我放"' : '') + (stars === 3 ? '，完美！' : '，再来一次拿三星？');
    $('result').classList.remove('hidden');
    setStatus('');
  }
  function openPicker() {
    const grid = $('modelGrid');
    grid.innerHTML = '';
    const prog = loadProgress();
    MODELS.forEach(m => {
      const card = document.createElement('div');
      card.className = 'card';
      const best = prog[m.id];
      card.innerHTML = '<h3>' + m.name + '</h3>'
        + '<div class="meta">' + m.cat + ' · 难度 ' + '★'.repeat(m.diff) + '☆'.repeat(3 - m.diff) + '<br />' + m.bricks.length + ' 块 · ' + makeSteps(m.bricks).length + ' 步</div>'
        + '<div class="best">' + (best ? '最佳 ' + '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) + ' ' + fmtTime(best.time) : '还没搭过') + '</div>';
      card.onclick = () => {
        if (mode === 'free' && state.bricks.length && !confirm('开始搭模型会清空底板上的积木，继续？')) return;
        startGuided(m);
      };
      grid.appendChild(card);
    });
    $('picker').classList.remove('hidden');
  }

  // ---------- 自由模式：存档 / 示例 ----------
  function save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state.bricks));
    toast('已保存 ' + state.bricks.length + ' 块积木');
  }
  function load() {
    const s = localStorage.getItem(SAVE_KEY);
    if (!s) return toast('没有存档');
    setBricks(JSON.parse(s));
    toast('已读取 ' + state.bricks.length + ' 块积木');
  }
  function clearAll() {
    if (!state.bricks.length) return toast('已经是空的');
    if (!confirm('确定清空所有积木？')) return;
    setBricks([]);
    toast('已清空');
  }
  function buildDemo() {
    const m = MODELS.find(x => x.id === 'house');
    setBricks(modelBricks(m));
    frameBricks(m.bricks);
    toast('示例小房子已加载（' + m.bricks.length + ' 块）');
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
      s.title = c.name;
      s.onclick = () => { state.colorIdx = i; renderPalette(); afterManualSelect(); };
      el.appendChild(s);
    });
  }
  function renderSizes() {
    const el = $('sizes');
    el.innerHTML = '';
    SIZES.forEach(([w, d], i) => {
      const b = document.createElement('div');
      const active = i === state.sizeIdx;
      b.className = 'size' + (active ? ' active' : '');
      b.textContent = active && state.rot ? d + 'x' + w : w + 'x' + d;   // 旋转后显示实际朝向
      b.onclick = () => { state.sizeIdx = i; state.rot = false; renderSizes(); afterManualSelect(); };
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
      b.onclick = () => { state.heightIdx = i; renderHeights(); afterManualSelect(); };
      el.appendChild(b);
    });
  }
  function afterManualSelect() {
    if (mode === 'guided') { renderStepPanel(); updateHoverVisual(); }
  }
  function rotate() {
    state.rot = !state.rot;
    renderSizes();
    afterManualSelect();
    if (mode === 'free') toast(state.rot ? '已旋转 90°' : '已旋转回原方向');
  }

  $('tab-free').onclick = toFreeMode;
  $('tab-guided').onclick = openPicker;
  $('btn-pick-close').onclick = () => $('picker').classList.add('hidden');
  $('btn-models').onclick = openPicker;
  $('btn-rotate').onclick = rotate;
  $('btn-undo').onclick = undo;
  $('btn-demo').onclick = buildDemo;
  $('btn-save').onclick = save;
  $('btn-load').onclick = load;
  $('btn-clear').onclick = clearAll;
  $('btn-restart').onclick = () => startGuided(guided.model);
  $('btn-auto').onclick = autoPlaceStep;
  $('btn-preview').onclick = () => { guided.preview = !guided.preview; $('btn-preview').textContent = guided.preview ? '关闭预览' : '预览成品'; renderPreview(); };
  $('btn-exit').onclick = toFreeMode;
  $('btn-again').onclick = openPicker;
  $('btn-keep').onclick = toFreeMode;

  // ---------- 输入 ----------
  const dom = renderer.domElement;
  const lastMouse = { x: 0, y: 0 };
  let dragging = false, panning = false, moved = 0, lx = 0, ly = 0;

  dom.addEventListener('pointerdown', (e) => {
    if (e.button === 0) {
      dragging = true; panning = e.shiftKey; moved = 0; lx = e.clientX; ly = e.clientY;
    } else if (e.button === 2) {
      removeAt(e.clientX, e.clientY);
      hover = null; updateHoverVisual();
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
      hover = null; updateHoverVisual();
      return;
    }
    hover = mode === 'free' ? pickFree(e.clientX, e.clientY) : pickGuided(e.clientX, e.clientY);
    hoverValid = hover ? canPlace(hover) : false;
    updateHoverVisual();
  });
  dom.addEventListener('pointerup', (e) => {
    if (e.button === 0 && dragging && !panning && moved < 6) place();
    dragging = false; panning = false;
  });
  dom.addEventListener('pointerleave', () => { hover = null; updateHoverVisual(); });
  dom.addEventListener('contextmenu', (e) => e.preventDefault());
  dom.addEventListener('wheel', (e) => { e.preventDefault(); cam.r *= e.deltaY > 0 ? 1.1 : 0.9; updateCamera(); }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') rotate();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    else if (/^[0-9]$/.test(e.key)) { const i = e.key === '0' ? 9 : parseInt(e.key) - 1; if (i < SIZES.length) { state.sizeIdx = i; state.rot = false; renderSizes(); afterManualSelect(); } }
    else if (e.key.toLowerCase() === 'h') { state.heightIdx = (state.heightIdx + 1) % HEIGHTS.length; renderHeights(); afterManualSelect(); }
  });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- 主循环 ----------
  function loop(t) {
    requestAnimationFrame(loop);
    // 模型模式：待放位置呼吸闪烁，鼠标悬停的那个更亮
    const pulse = 0.32 + 0.12 * Math.sin(t * 0.004);
    const hm = mode === 'guided' && hover ? hover.mesh : null;
    for (const m of slotGroup.children) {
      m.material.opacity = m === hm ? 0.85 : pulse;
      m.material.emissiveIntensity = m === hm ? 0.6 : 0.15;
    }
    renderer.render(scene, camera);
  }

  // 调试/自动化测试用句柄
  window.__lego = { state, cam, camera, scene, guided: () => guided, mode: () => mode, canPlace, startGuided, toFreeMode, stepParts, selectionMatches, makeSteps,
    pickGuidedAt: (x, y) => pickGuided(x, y), slotCount: () => slotGroup.children.length, slotPos: (i) => { const m = slotGroup.children[i]; return [m.position.x, m.position.y, m.position.z]; } };

  renderPalette();
  renderSizes();
  renderHeights();
  syncBrickMeshes();
  buildDemo();
  loop(0);
})();
