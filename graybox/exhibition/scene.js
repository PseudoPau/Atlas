import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const CHAPTERS = [
  ['创作者也在被创造', -6.8, 5.3],
  ['被安排的观看', -7.0, -1.9],
  ['无法切除的替身', -5.9, -8.0],
  ['投影与位置', 6.2, -7.3],
  ['建筑、绘图与造世界', .1, -4.0],
  ['时间与未完成', 6.9, 5.2],
  ['发表自己的世界', 7.0, -.5],
  ['还没有说尽的句子', -.3, 5.4],
];

export async function createExhibitionScene({ canvas, onSelect = () => {}, onViewChange = () => {}, onReady = () => {}, onSourceSelect = () => {}, onArchiveSelect = () => {}, onNavigationStart = () => {}, onNavigationEnd = () => {}, sources = [], exhibits = [] }) {
  const chapters = CHAPTERS.map((fallback, index) => {
    const item = exhibits.find(entry => entry.index === index);
    const position = Array.isArray(item?.position) && item.position.length === 2 && item.position.every(Number.isFinite) ? item.position : fallback.slice(1);
    return [item?.title || fallback[0], ...position];
  });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor('#e9e8e0');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9e8e0');
  scene.fog = new THREE.Fog('#e9e8e0', 43, 100);
  const camera = new THREE.PerspectiveCamera(48, 1, .08, 150);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .1;
  controls.enablePan = false;
  controls.minDistance = 2.7;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * .485;
  controls.minPolarAngle = .06;
  controls.rotateSpeed = .5;
  controls.zoomSpeed = .55;

  let view = 'entrance', selectedIndex = null, observation = 'framed', sourceId = null, hoverKey = null;
  let disposed = false, paused = false, dirty = true, raf = 0, transition = null;
  let pointerDown = null;
  const sceneMaterials = new Set(), geometries = new Set(), textures = new Set();
  const pickables = [], islands = [], markers = [], wallGroups = {}, fixtureGroup = new THREE.Group();
  const sourceDisplays = new Map(), motionParts = [];
  const motionLevels = Array(8).fill(0), motionTargets = Array(8).fill(0);
  let motionTime = 0;
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.3);
  scene.add(fixtureGroup);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const material = (color, props = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0, ...props });
    sceneMaterials.add(m); return m;
  };
  const MAT = {
    floor: material('#d9d8cd'), wall: material('#eae9e2'), white: material('#e8e5db'),
    paper: material('#d9d3bc'), chalk: material('#d0d0c5'), charcoal: material('#393d38'),
    rust: material('#9e523a'), blue: material('#536a6f'), sage: material('#839082'),
    brass: material('#a89160', { roughness: .58, metalness: .42 }),
    metal: material('#55594e', { roughness: .54, metalness: .25 }),
    glass: material('#8a9d9b', { transparent: true, opacity: .46, roughness: .24, metalness: .04, depthWrite: false, side: THREE.DoubleSide }),
    light: material('#fff4d7', { emissive: '#fff2cf', emissiveIntensity: 1.1 }),
  };

  function mesh(geometry, mat, parent = scene) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, mat);
    object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
  }
  function box(parent, x, y, z, w, h, d, mat = MAT.white) {
    const object = mesh(new THREE.BoxGeometry(w, h, d), mat, parent); object.position.set(x, y, z); return object;
  }
  function cylinder(parent, x, y, z, r, h, mat = MAT.charcoal, segments = 40) {
    const object = mesh(new THREE.CylinderGeometry(r, r, h, segments), mat, parent); object.position.set(x, y, z); return object;
  }
  function textTexture(lines, { width = 1024, height = 512, background = '#eeede5', color = '#3a4039', title = false } = {}) {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    const ctx = c.getContext('2d'); ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
    const margin = width * .09;
    lines.forEach((line, i) => {
      ctx.font = `${i === 0 && title ? '400' : '400'} ${i === 0 ? height * .15 : height * .085}px ${i === 0 && title ? 'Georgia,' : ''} "Microsoft YaHei",sans-serif`;
      ctx.fillStyle = i === 0 ? color : '#6f756a';
      ctx.fillText(line, margin, height * .24 + i * height * .18, width - margin * 2);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; textures.add(t); return t;
  }
  function panel(parent, texture, width, height, x, y, z, rot = 0) {
    const mat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }); sceneMaterials.add(mat);
    const p = mesh(new THREE.PlaneGeometry(width, height), mat, parent); p.position.set(x, y, z); p.rotation.y = rot; p.castShadow = false; return p;
  }
  function wall(name, x, y, z, width, height, rot = 0) {
    const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = rot; scene.add(group); wallGroups[name] = group;
    box(group, 0, 0, 0, width, height, .26, MAT.wall);
    box(group, 0, -height / 2 + .11, .16, width, .22, .035, MAT.chalk);
    return group;
  }
  function wallPanel(parent, lines, x, y, width, height) {
    const tex = textTexture(lines, { title: true, width: 1536, height: Math.round(1536 * height / width) });
    box(parent, x, y, .2, width + .09, height + .09, .065, MAT.chalk);
    return panel(parent, tex, width, height, x, y, .245);
  }
  function line(parent, points, color = '#b1b2a5', opacity = 1) {
    const geom = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p))); geometries.add(geom);
    const mat = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }); sceneMaterials.add(mat);
    const item = new THREE.Line(geom, mat); parent.add(item); return item;
  }
  function edgeBox(parent, x, y, z, w, h, d, color = '#687268') {
    const geom = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)); geometries.add(geom);
    const mat = new THREE.LineBasicMaterial({ color }); sceneMaterials.add(mat);
    const item = new THREE.LineSegments(geom, mat); item.position.set(x, y, z); parent.add(item); return item;
  }
  function movable(index, object, position = [0, 0, 0], rotation = [0, 0, 0]) {
    motionParts.push({ index, object, basePosition: object.position.clone(), baseRotation: object.rotation.clone(), position: new THREE.Vector3(...position), rotation });
    return object;
  }
  function applyMotion() {
    for (const part of motionParts) {
      const amount = motionLevels[part.index];
      part.object.position.copy(part.basePosition).addScaledVector(part.position, amount);
      part.object.rotation.set(part.baseRotation.x + part.rotation[0] * amount, part.baseRotation.y + part.rotation[1] * amount, part.baseRotation.z + part.rotation[2] * amount);
    }
  }

  // A restrained room: open entrance, daylight at the back, references on all four sides.
  box(scene, 0, -.16, 0, 28.5, .32, 30, MAT.floor);
  const floorNoise = document.createElement('canvas'); floorNoise.width = floorNoise.height = 256;
  const nctx = floorNoise.getContext('2d'); const noise = nctx.createImageData(256, 256);
  let seed = 31;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647; const v = 202 + (seed % 16);
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v; noise.data[i + 3] = 255;
  }
  nctx.putImageData(noise, 0, 0);
  const noiseTexture = new THREE.CanvasTexture(floorNoise); noiseTexture.wrapS = noiseTexture.wrapT = THREE.RepeatWrapping; noiseTexture.repeat.set(12, 12); textures.add(noiseTexture); MAT.floor.roughnessMap = noiseTexture;
  const back = wall('back', 0, 4, -14, 28, 8);
  const left = wall('left', -14, 4, 0, 28, 8, Math.PI / 2);
  const right = wall('right', 14, 4, 0, 28, 8, -Math.PI / 2);
  const front = new THREE.Group(); front.position.set(0, 4, 14); front.rotation.y = Math.PI; scene.add(front); wallGroups.front = front;
  box(front, -11, 0, 0, 6, 8, .26, MAT.wall); box(front, 11, 0, 0, 6, 8, .26, MAT.wall); box(front, 0, 3, 0, 16, 2, .26, MAT.wall);
  wallPanel(back, ['GRAYBOX', '关于观看、替身、表征与造世界', '一个持续发展的作者项目'], -4.2, .5, 9.0, 3.5);
  wallPanel(left, ['观看 / 记录', '原作、阅读与研究线索'], 0, 3.3, 7, .65);
  wallPanel(right, ['工具 / 构造', '材料怎样成为判断'], 0, 3.3, 7, .65);
  // The archive cabinet is a physical index for the thick research, not another wall.
  const archive = new THREE.Group(); archive.position.set(-10.8, 0, -11.9); scene.add(archive);
  box(archive, 0, 2.2, 0, 3.3, 4.7, .65, MAT.charcoal);
  for (const y of [.55, 1.55, 2.55, 3.55]) {
    box(archive, 0, y, .38, 2.95, .08, .16, MAT.brass);
    for (let j = 0; j < 5; j++) box(archive, -1.05 + j * .5, y + .42, .32, .34, .72, .28, [MAT.paper, MAT.chalk, MAT.rust, MAT.sage, MAT.white][j]);
  }
  const archiveLabel = textTexture(['ARCHIVE', '原始研究 / 阅读回应 / 图纸', '取出材料，再进入主线'], { width: 1024, height: 420, title: true });
  panel(archive, archiveLabel, 2.85, 1.15, 0, 4.95, .33);
  archive.traverse(object => { if (object.isMesh) object.userData.archive = true; });
  const fallbackSources = [
    { id: 'event-map', title: '原作 · 事件坐标图', label: '投影与位置', image: 'assets/event-coordinate-map.png', chapters: [3, 4], location: { wall: 'back', x: 7.4, y: .1, width: 4.1, height: 5.3 } },
    { id: 'original-poster', title: '原作图稿', label: 'Graybox · 绘图与造世界', image: 'assets/original-poster.jpg', chapters: [4, 6], location: { wall: 'left', x: -5.5, y: .1, width: 4.8, height: 5.3 } },
    { id: 'manual-page-9', title: 'Operational Manual · 第9页', label: '设计方法与原稿中的图像参照', image: 'assets/manual-page-9.png', chapters: [0, 4], location: { wall: 'right', x: 4.8, y: .1, width: 4.8, height: 5.3 } },
  ];
  const displaySources = (sources.length ? sources : fallbackSources).filter(item => item?.id && wallGroups[item.location?.wall]);
  function sourceTexture(item) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#eeede5'; ctx.fillRect(0, 0, c.width, c.height);
    const drawWrapped = (text, y, size, color, limit = 4) => {
      ctx.fillStyle = color; ctx.font = `400 ${size}px "Microsoft YaHei",sans-serif`;
      let line = '', count = 0;
      for (const char of String(text || '')) {
        if (ctx.measureText(line + char).width > 830 && line) { ctx.fillText(line, 96, y); y += size * 1.5; line = char; if (++count >= limit) break; }
        else line += char;
      }
      if (line && count < limit) { ctx.fillText(line, 96, y); y += size * 1.5; }
      return y;
    };
    drawWrapped(item.label || item.kind || '研究来源', 100, 26, '#6f756a', 2);
    const titleEnd = drawWrapped(item.title, 215, 46, '#333d32', 4);
    if (item.author) drawWrapped(item.author, Math.max(510, titleEnd + 45), 28, '#6f756a', 2);
    ctx.strokeStyle = '#bac0b1'; ctx.beginPath(); ctx.moveTo(96, 646); ctx.lineTo(925, 646); ctx.stroke();
    drawWrapped('选择查看来源与关联', 703, 23, '#6f756a', 1);
    const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; textures.add(texture); return texture;
  }
  await Promise.all(displaySources.map(async item => {
    const loc = item.location, parent = wallGroups[loc.wall];
    const width = Number.isFinite(loc.width) ? loc.width : 4.6, height = Number.isFinite(loc.height) ? loc.height : 4.8;
    const x = Number.isFinite(loc.x) ? loc.x : 0, y = Number.isFinite(loc.y) ? loc.y : 0;
    const group = new THREE.Group(); group.position.set(x, y, .24); parent.add(group);
    const frame = box(group, 0, 0, 0, width + .12, height + .12, .09, MAT.chalk);
    let texture = null;
    if (item.image && !/^(?:[a-z]+:|\/|\.\.)/i.test(item.image)) {
      texture = await new Promise(resolve => new THREE.TextureLoader().load('./' + item.image, t => { t.colorSpace = THREE.SRGBColorSpace; textures.add(t); resolve(t); }, undefined, () => resolve(null)));
    }
    if (texture) {
      const aspect = texture.image.width / texture.image.height, availableHeight = Math.max(.5, height - .86);
      const w = Math.min(width - .1, availableHeight * aspect), h = w / aspect;
      panel(group, texture, w, h, 0, .4, .065);
      const caption = textTexture([item.title, item.label || item.kind || '研究来源'], { width: 1536, height: 256 });
      panel(group, caption, width - .08, .68, 0, -height / 2 + .4, .065);
    } else panel(group, sourceTexture(item), width - .05, height - .05, 0, 0, .065);
    group.traverse(object => { if (object.isMesh) object.userData.sourceId = String(item.id); });
    const highlight = edgeBox(group, 0, 0, .07, width + .21, height + .21, .04, '#a88f52');
    highlight.material.transparent = true; highlight.material.opacity = 0;
    sourceDisplays.set(String(item.id), { item, group, frame, highlight, glow: 0, targetGlow: 0, width, height });
  }));

  scene.add(new THREE.HemisphereLight('#fff9e7', '#9a9a8c', 2.15));
  const sun = new THREE.DirectionalLight('#fff6df', 3.0); sun.position.set(-9, 18, 8); sun.target.position.set(2, 0, -3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -20; sun.shadow.camera.right = 20; sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -20; sun.shadow.camera.near = 1; sun.shadow.camera.far = 65; sun.shadow.bias = -.00035; sun.shadow.normalBias = .025; sun.shadow.radius = 4; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#e3eff2', .8); fill.position.set(8, 9, -10); scene.add(fill);
  for (const x of [-8.5, 8.5]) {
    box(fixtureGroup, x, 7.65, 0, .08, .09, 27, MAT.charcoal);
    for (let z = -10; z <= 10; z += 5) { box(fixtureGroup, x, 7.57, z, .14, .06, 3.5, MAT.light); }
  }
  for (let z = -12; z <= 12; z += 4) line(scene, [[-14, .005, z], [14, .005, z]], '#c0c1b5', .32);
  line(scene, [[0, .006, -14], [0, .006, 14]], '#c0c1b5', .2);

  // Soft contact shadows hold each sculpture to the floor without large textures.
  const shadowCanvas = document.createElement('canvas'); shadowCanvas.width = shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d'); const gradient = sctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(40,40,30,.28)'); gradient.addColorStop(.48, 'rgba(40,40,30,.11)'); gradient.addColorStop(1, 'rgba(40,40,30,0)'); sctx.fillStyle = gradient; sctx.fillRect(0, 0, 128, 128);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas); textures.add(shadowTexture);
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: .7 }); sceneMaterials.add(shadowMaterial);

  function island(index, width, depth, baseHeight = .48) {
    const [, x, z] = chapters[index]; const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group); islands.push(group);
    const shadow = mesh(new THREE.PlaneGeometry(width * 2.2, depth * 2.2), shadowMaterial, group); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .009; shadow.castShadow = shadow.receiveShadow = false;
    if (baseHeight) { box(group, 0, baseHeight / 2, 0, width, baseHeight, depth, MAT.white); box(group, 0, .035, 0, width * .92, .07, depth * .92, MAT.charcoal); }
    const marker = box(group, 0, .014, depth / 2 + .26, width * .72, .018, .045, MAT.brass); marker.visible = false; markers.push(marker);
    const labelTexture = textTexture([String(index + 1).padStart(2, '0'), chapters[index][0]], { width: 768, height: 256, background: '#deded3' });
    const label = panel(group, labelTexture, 2.05, .67, 0, .021, depth / 2 + .85); label.rotation.x = -Math.PI / 2;
    group.userData.chapter = index; return group;
  }

  // 01 / the same pieces meeting different constraints.
  {
    const g = island(0, 3.5, 2.5, .82);
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 1.03;
      movable(0, box(g, x, .88, 0, .86, .07, 1.8, MAT.paper), [(j - 1) * .14, .02, j * .08]);
      box(g, x, 1.01 + j * .05, -.35, .5, .18 + j * .1, .45, [MAT.charcoal, MAT.rust, MAT.sage][j]);
      box(g, x, .99, .43, .58, .16, .3, MAT.chalk);
      edgeBox(g, x, 1.2, 0, .78, .6, 1.7);
    }
  }
  // 02 / an actual aperture; the ochre object is occluded from its frontal viewing point.
  {
    const g = island(1, 4.6, 3.5, .32);
    const z = 1.05;
    box(g, -1.65, 2.25, z, 1.55, 3.7, .18, MAT.blue);
    box(g, 1.65, 2.25, z, 1.55, 3.7, .18, MAT.blue);
    box(g, 0, 3.82, z, 1.75, .56, .18, MAT.blue);
    box(g, 0, .75, z, 1.75, .7, .18, MAT.blue);
    cylinder(g, -.05, 1.45, -.8, .5, 2.2, MAT.charcoal);
    const sphere = mesh(new THREE.SphereGeometry(.57, 32, 24), MAT.rust, g); sphere.position.set(1.65, 1.25, -.6);
    box(g, 1.65, .58, -.6, .92, .5, .92, MAT.paper);
    for (let i = 0; i < 4; i++) line(g, [[-1 + i * .7, .335, 1.65], [-.25 + i * .15, .335, -.6]], '#899082', .65);
  }
  // 03 / multiple incomplete versions overlap, without pretending to identify a person.
  {
    const g = island(2, 3.2, 2.45, .38);
    for (let i = 0; i < 4; i++) {
      const p = box(g, -.65 + i * .42, 1.8 + i * .1, -.65 + i * .43, 1.3, 2.8, .055, i === 0 ? MAT.charcoal : MAT.glass); p.rotation.y = -.23 + i * .16;
      const frame = edgeBox(g, -.65 + i * .42, 1.8 + i * .1, -.65 + i * .43, 1.3, 2.8, .055, '#677c77'); frame.rotation.copy(p.rotation);
      for (const layer of [p, frame]) movable(2, layer, [(i - 1.5) * .23, 0, (i - 1.5) * .2]);
    }
  }
  // 04 / projection table; axes and a folded surface have distinct dimensions.
  {
    const g = island(3, 3.5, 3.0, .7);
    cylinder(g, 0, .765, 0, 1.3, .09, MAT.paper, 64);
    for (let r of [.45, .83, 1.22]) {
      const points = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; points.push([Math.cos(a) * r, .818, Math.sin(a) * r]); } line(g, points, '#879285');
    }
    line(g, [[-1.4, .82, 0], [1.4, .82, 0]], '#4d5e57'); line(g, [[0, .82, -1.4], [0, .82, 1.4]], '#4d5e57');
    for (const [x, y, z] of [[-.7, 1.1, .4], [.4, 1.8, -.5], [.82, 1.3, .5], [-.3, 2.1, -.9]]) {
      cylinder(g, x, (.82 + y) / 2, z, .015, y - .82, MAT.brass, 8);
      const dot = mesh(new THREE.SphereGeometry(.09, 16, 12), MAT.rust, g); dot.position.set(x, y, z);
    }
  }
  // 05 / an inhabitable skeletal cube, the central object in the room.
  {
    const g = island(4, 4.1, 3.8, .23);
    for (const x of [-1.5, 1.5]) for (const z of [-1.35, 1.35]) box(g, x, 2.1, z, .1, 3.8, .1, MAT.charcoal);
    for (const y of [.3, 1.5, 2.7, 3.9]) {
      box(g, 0, y, -1.35, 3.1, .1, .1, MAT.charcoal); box(g, 0, y, 1.35, 3.1, .1, .1, MAT.charcoal);
      box(g, -1.5, y, 0, .1, .1, 2.7, MAT.charcoal); box(g, 1.5, y, 0, .1, .1, 2.7, MAT.charcoal);
    }
    movable(4, box(g, -.6, 1.49, -.1, 1.75, .07, 2.5, MAT.paper), [-.38, 0, .15]);
    movable(4, box(g, .6, 2.69, -.1, 1.75, .07, 2.5, MAT.chalk), [.38, 0, -.15]);
    box(g, .95, 2.1, -1.3, 1.0, 1.1, .055, MAT.rust);
    box(g, -.95, .9, -1.3, 1.0, 1.1, .055, MAT.blue);
    for (let j = 0; j < 6; j++) box(g, -.9 + j * .28, .4 + j * .18, .65, .3, .08, .8, MAT.charcoal);
    const suspended = mesh(new THREE.TorusGeometry(.58, .025, 8, 64), MAT.brass, g); suspended.position.set(.3, 2.1, .3); suspended.rotation.y = .6;
  }
  // 06 / a kept-open working state, with sheets held inside a displaced lid.
  {
    const g = island(5, 3.1, 2.4, .56);
    box(g, 0, .88, 0, 2.1, .55, 1.5, MAT.charcoal);
    box(g, .08, 1.19, .06, 1.85, .12, 1.3, MAT.paper);
    const lid = box(g, -.6, 1.75, -.43, 2.15, .1, 1.55, MAT.charcoal); lid.rotation.z = -.32; lid.rotation.x = -.65;
    movable(5, lid, [-.1, .22, -.12], [-.2, 0, -.08]);
    for (let j = 0; j < 3; j++) { const sheet = box(g, .3 + j * .16, 1.3 + j * .035, .16 + j * .08, 1.45, .018, .85, MAT.white); sheet.rotation.y = .07 + j * .06; movable(5, sheet, [j * .09, j * .055, j * .08], [0, j * .04, 0]); }
  }
  // 07 / several entrances describe the same small volume.
  {
    const g = island(6, 3.8, 3.2, .18);
    for (let j = 0; j < 3; j++) {
      const door = new THREE.Group(); door.position.set(0, .18, (j - 1) * .9); door.rotation.y = (j - 1) * .25; g.add(door);
      movable(6, door, [0, 0, (j - 1) * .12], [0, (j - 1) * .16, 0]);
      const mat = [MAT.charcoal, MAT.rust, MAT.sage][j];
      box(door, -.95, 1.4, 0, .14, 2.8, .15, mat); box(door, .95, 1.4, 0, .14, 2.8, .15, mat); box(door, 0, 2.73, 0, 2.04, .14, .15, mat);
    }
    const ball = mesh(new THREE.SphereGeometry(.43, 24, 20), MAT.paper, g); ball.position.set(0, .65, -.1);
  }
  // 08 / remnants keep a spatial presence rather than being hidden behind an archive link.
  {
    const g = island(7, 3.8, 2.4, .12);
    for (let j = 0; j < 9; j++) {
      const fragment = box(g, Math.sin(j * 2.4) * 1.3, .16 + (j % 3) * .05, Math.cos(j * 2.1) * .7, .55 + (j % 3) * .15, .035, .42 + (j % 2) * .14, j === 4 ? MAT.rust : MAT.paper);
      fragment.rotation.y = j * .48;
      movable(7, fragment, [fragment.position.x * .12, .02, fragment.position.z * .12]);
    }
    for (let j = 0; j < 7; j++) {
      const a = j * .53; const piece = cylinder(scene, Math.sin(a) * .7 - 1.3, .015, 8 + j * .58, .16 + (j % 3) * .035, .023, MAT.paper, 7); piece.rotation.y = j;
    }
  }
  islands.forEach((group, index) => group.traverse(object => { if (object.isMesh && object.material !== shadowMaterial) { object.userData.chapter = index; pickables.push(object); } }));

  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  function visibleObject(object) {
    for (let item = object; item; item = item.parent) if (!item.visible) return false;
    return !(object.material === shadowMaterial);
  }
  function firstHit() {
    return raycaster.intersectObjects(scene.children, true).find(h => h.object.isMesh && visibleObject(h.object) && !(view === 'section' && h.point.z > 2.3));
  }
  function hitAt(event) {
    const rect = canvas.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return firstHit();
  }
  function pointDown(event) { if (!paused) pointerDown = { x: event.clientX, y: event.clientY, time: performance.now(), button: event.button }; }
  function pointUp(event) {
    const start = pointerDown;
    pointerDown = null;
    if (paused || !start || start.button !== 0 || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6 || performance.now() - start.time > 650) return;
    const hit = hitAt(event);
    if (hit?.object.userData.sourceId) onSourceSelect(hit.object.userData.sourceId);
    else if (hit?.object.userData.archive) onArchiveSelect();
    else if (Number.isInteger(hit?.object.userData.chapter)) onSelect(hit.object.userData.chapter);
  }
  function pointMove(event) {
    if (paused || pointerDown) return;
    const hit = hitAt(event)?.object.userData;
    const next = hit?.sourceId ? `source:${hit.sourceId}` : Number.isInteger(hit?.chapter) ? `chapter:${hit.chapter}` : null;
    if (next !== hoverKey) { hoverKey = next; updateMarkers(); }
    canvas.style.cursor = next ? 'pointer' : 'grab';
  }
  function pointLeave() {
    pointerDown = null; hoverKey = null; canvas.style.cursor = 'grab'; updateMarkers();
  }
  canvas.addEventListener('pointerdown', pointDown); canvas.addEventListener('pointerup', pointUp);
  canvas.addEventListener('pointermove', pointMove); canvas.addEventListener('pointerleave', pointLeave); canvas.addEventListener('pointercancel', pointLeave);
  controls.addEventListener('change', () => { dirty = true; });
  controls.addEventListener('start', () => { transition = null; onNavigationStart(); });
  controls.addEventListener('end', () => { onNavigationEnd(); });

  function configureView(next) {
    view = ['entrance', 'plan', 'axon', 'section'].includes(next) ? next : 'entrance';
    wallGroups.back.visible = true; wallGroups.left.visible = true;
    wallGroups.front.visible = view === 'entrance'; wallGroups.right.visible = view === 'entrance';
    fixtureGroup.visible = view === 'entrance';
    if (view === 'plan') Object.values(wallGroups).forEach(g => { g.visible = false; });
    renderer.clippingPlanes = view === 'section' ? [cutPlane] : [];
    controls.enableRotate = view !== 'plan'; controls.minDistance = view === 'entrance' ? 2.7 : 15; controls.maxDistance = 48;
    camera.fov = view === 'plan' ? 48 : 48; camera.updateProjectionMatrix();
    dirty = true;
  }
  function travel(position, target, instant = false) {
    const p = new THREE.Vector3(...position), t = new THREE.Vector3(...target);
    if (instant || reducedMotion) { transition = null; camera.position.copy(p); controls.target.copy(t); controls.update(); dirty = true; }
    else transition = { start: performance.now(), fromPosition: camera.position.clone(), fromTarget: controls.target.clone(), position: p, target: t, duration: 1150 };
  }
  function updateMarkers() {
    markers.forEach((m, i) => {
      m.visible = selectedIndex === i || hoverKey === `chapter:${i}`;
      m.scale.x = selectedIndex === i ? 1 : .65;
      motionTargets[i] = selectedIndex === i ? 1 : 0;
      if (reducedMotion) motionLevels[i] = motionTargets[i];
    });
    const exhibit = exhibits.find(item => item.index === selectedIndex);
    sourceDisplays.forEach((display, id) => {
      const related = display.item.chapters?.includes(selectedIndex) || exhibit?.sourceIds?.includes(id);
      display.targetGlow = sourceId === id || hoverKey === `source:${id}` ? 1 : related ? .52 : 0;
      if (reducedMotion) { display.glow = display.targetGlow; display.highlight.material.opacity = display.glow; }
    });
    if (reducedMotion) applyMotion();
    dirty = true;
  }
  function setView(name, instant = false) {
    configureView(name); selectedIndex = null; sourceId = null; hoverKey = null; updateMarkers();
    const mobile = (canvas.clientWidth || 800) < 600;
    const shots = {
      entrance: { position: mobile ? [0, 5.7, 13.1] : [0, 4.45, 12.8], target: [0, 1.25, -4.8] },
      plan: { position: [0, mobile ? 44 : 36, .04], target: [0, 0, 0] },
      axon: { position: [mobile ? 29 : 25, mobile ? 30 : 23, mobile ? 34 : 27], target: [0, .3, -1] },
      section: { position: [mobile ? 24 : 19, mobile ? 16 : 12, mobile ? 29 : 25], target: [0, 1.2, -4] },
    };
    const shot = shots[view]; travel(shot.position, shot.target, instant); onViewChange(view);
  }
  function focusChapter(index, { instant = false } = {}) {
    index = Number(index); if (!Number.isInteger(index) || index < 0 || index > 7) return;
    configureView('entrance'); selectedIndex = index; sourceId = null; hoverKey = null; updateMarkers();
    const [, x, z] = chapters[index];
    if (index === 1) {
      observation = 'framed'; travel([x, 2.5, z + 7.5], [x, 2.15, z - .3], instant);
    } else {
      const lateral = x < 0 ? 2.3 : -2.3;
      travel([x + lateral, index === 4 ? 4.4 : 3.6, Math.min(12.7, z + (index === 4 ? 7.8 : 6.4))], [x, index === 4 ? 1.9 : 1.2, z], instant);
    }
    onViewChange(view);
  }
  function setObservation(mode) {
    observation = mode === 'around' ? 'around' : 'framed'; selectedIndex = 1; sourceId = null; configureView('entrance'); updateMarkers();
    const [, x, z] = chapters[1];
    if (observation === 'around') travel([x + 5.1, 3.2, z + 4.5], [x + .5, 1.8, z - .15]);
    else travel([x, 2.5, z + 7.5], [x, 2.15, z - .3]);
    onViewChange(view);
  }
  function focusSource(id, { instant = false } = {}) {
    const display = sourceDisplays.get(String(id));
    if (!display) return false;
    configureView('entrance'); sourceId = String(id); hoverKey = null; updateMarkers();
    scene.updateMatrixWorld(true);
    const center = display.group.getWorldPosition(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(display.group.getWorldQuaternion(new THREE.Quaternion()));
    const distance = THREE.MathUtils.clamp(Math.max(display.width, display.height) * 1.4, 5.5, 9);
    const position = center.clone().addScaledVector(normal, distance); position.y += .25;
    travel(position.toArray(), center.toArray(), instant); onViewChange(view);
    return true;
  }
  function resize() {
    const width = Math.max(1, canvas.clientWidth || canvas.parentElement?.clientWidth || 800);
    const height = Math.max(1, canvas.clientHeight || canvas.parentElement?.clientHeight || 600);
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); dirty = true;
  }
  function getState() { return { view, selectedIndex, observation, sourceId, motionLevels: [...motionLevels], camera: camera.position.toArray(), target: controls.target.toArray() }; }
  function getScreenPosition(index) {
    const rect = canvas.getBoundingClientRect();
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    for (const object of pickables.filter(o => o.userData.chapter === index && visibleObject(o))) {
      const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
      const projected = center.clone().project(camera);
      if (Math.abs(projected.x) > .97 || Math.abs(projected.y) > .97 || projected.z > 1) continue;
      pointer.set(projected.x, projected.y); raycaster.setFromCamera(pointer, camera);
      if (firstHit()?.object.userData.chapter === index) return { x: rect.left + (projected.x + 1) * rect.width / 2, y: rect.top + (1 - projected.y) * rect.height / 2 };
    }
    return null;
  }
  function getSourceScreenPosition(id) {
    const display = sourceDisplays.get(String(id)); if (!display || !visibleObject(display.group)) return null;
    const rect = canvas.getBoundingClientRect(); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    for (const [x, y] of [[0, 0], [-.25, 0], [.25, 0], [0, .25], [0, -.25]]) {
      const projected = display.group.localToWorld(new THREE.Vector3(x * display.width, y * display.height, .12)).project(camera);
      if (Math.abs(projected.x) > .97 || Math.abs(projected.y) > .97 || projected.z > 1) continue;
      pointer.set(projected.x, projected.y); raycaster.setFromCamera(pointer, camera);
      if (firstHit()?.object.userData.sourceId === String(id)) return { x: rect.left + (projected.x + 1) * rect.width / 2, y: rect.top + (1 - projected.y) * rect.height / 2 };
    }
    return null;
  }
  function restore(state) {
    if (!state || !Array.isArray(state.camera) || !Array.isArray(state.target) || state.camera.length !== 3 || state.target.length !== 3 || ![...state.camera, ...state.target].every(Number.isFinite)) return;
    configureView(state.view); selectedIndex = Number.isInteger(state.selectedIndex) && state.selectedIndex >= 0 && state.selectedIndex < 8 ? state.selectedIndex : null; observation = state.observation === 'around' ? 'around' : 'framed';
    sourceId = sourceDisplays.has(state.sourceId) ? state.sourceId : null; hoverKey = null;
    const safe = state.camera.map((v, i) => THREE.MathUtils.clamp(v, i === 1 ? .6 : -48, 48));
    travel(safe, state.target.map(v => THREE.MathUtils.clamp(v, -14, 14)), true); updateMarkers();
    motionLevels.forEach((_, index) => { motionLevels[index] = !reducedMotion && Number.isFinite(state.motionLevels?.[index]) ? THREE.MathUtils.clamp(state.motionLevels[index], 0, 1) : motionTargets[index]; });
    applyMotion(); motionTime = 0; onViewChange(view);
  }
  function animate(time) {
    if (disposed) return;
    raf = requestAnimationFrame(animate);
    if (paused) return;
    const delta = motionTime ? Math.min((time - motionTime) / 1000, .05) : 1 / 60; motionTime = time;
    const blend = reducedMotion ? 1 : 1 - Math.exp(-delta * 8);
    let moving = false;
    motionLevels.forEach((level, index) => {
      if (level === motionTargets[index]) return;
      const next = level + (motionTargets[index] - level) * blend;
      motionLevels[index] = Math.abs(next - motionTargets[index]) < .002 ? motionTargets[index] : next; moving = true;
    });
    if (moving) { applyMotion(); dirty = true; }
    sourceDisplays.forEach(display => {
      if (display.glow === display.targetGlow) return;
      const next = display.glow + (display.targetGlow - display.glow) * blend;
      display.glow = Math.abs(next - display.targetGlow) < .002 ? display.targetGlow : next;
      display.highlight.material.opacity = display.glow; dirty = true;
    });
    if (transition) {
      const n = Math.min(1, (time - transition.start) / transition.duration); const eased = n * n * (3 - 2 * n);
      camera.position.lerpVectors(transition.fromPosition, transition.position, eased); controls.target.lerpVectors(transition.fromTarget, transition.target, eased); dirty = true;
      if (n === 1) transition = null;
    }
    controls.update();
    if (view === 'entrance' && !transition) {
      const clampedX = THREE.MathUtils.clamp(camera.position.x, -13.4, 13.4), clampedZ = THREE.MathUtils.clamp(camera.position.z, -13.4, 13.5);
      if (camera.position.x !== clampedX || camera.position.z !== clampedZ) { camera.position.x = clampedX; camera.position.z = clampedZ; dirty = true; }
      camera.position.y = Math.max(.65, camera.position.y);
    }
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas);
  const api = {
    focusChapter, focusSource, setView, setObservation, resize, getState, restore, getScreenPosition, getSourceScreenPosition,
    pause(value) { paused = Boolean(value); if (paused) transition = null; controls.enabled = !paused; motionTime = 0; pointerDown = null; if (!paused) dirty = true; },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); resizeObserver.disconnect(); controls.dispose(); canvas.removeEventListener('pointerdown', pointDown); canvas.removeEventListener('pointerup', pointUp);
      canvas.removeEventListener('pointermove', pointMove); canvas.removeEventListener('pointerleave', pointLeave); canvas.removeEventListener('pointercancel', pointLeave);
      geometries.forEach(g => g.dispose()); sceneMaterials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); renderer.dispose();
    },
  };
  resize(); setView('entrance', true); requestAnimationFrame(animate); onReady(api);
  return api;
}
