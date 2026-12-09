// Sculptural PBR Three.js Quantum Astrolabe & QFT Phase-Interference Instrument.
// Uses a procedural studio reflection environment (PMREMGenerator) so machined platinum rings,
// brushed brass calibration collars, a faceted quartz octahedral core, and 36 harmonic needles
// render with real metallic specular highlights instead of flat wireframes.
import * as THREE from '/vendor/three.module.js';

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06070a);

  const panels = [
    { pos: [0, 8, 4], scale: [14, 6, 0.2], color: 0xf7f5ef },
    { pos: [-9, 2, 5], scale: [6, 10, 0.2], color: 0xe6d2a8 },
    { pos: [9, -1, 4], scale: [6, 10, 0.2], color: 0xcbd3df },
    { pos: [0, -8, 2], scale: [12, 4, 0.2], color: 0x3b414d },
    { pos: [0, 2, -9], scale: [12, 8, 0.2], color: 0x9aa4b4 },
  ];
  for (const p of panels) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(p.scale[0], p.scale[1], p.scale[2]),
      new THREE.MeshBasicMaterial({ color: p.color })
    );
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function initQftLattice(canvas) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  scene.environment = buildStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 3.2, 15.6);
  camera.lookAt(0, 0.05, 0);

  // Studio 3-point lighting for deep platinum and brass specular modeling
  const keyLight = new THREE.DirectionalLight(0xfcfaf4, 3.4);
  keyLight.position.set(5, 8, 7);
  scene.add(keyLight);

  const brassRim = new THREE.PointLight(0xd8b97c, 5.6, 28);
  brassRim.position.set(-5.5, 2.2, 4.5);
  scene.add(brassRim);

  const coolFill = new THREE.PointLight(0xbcc9dc, 3.0, 24);
  coolFill.position.set(5.5, -2.0, 4.0);
  scene.add(coolFill);

  const root = new THREE.Group();
  scene.add(root);

  const platinumMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e8ed,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5,
  });

  const darkTitaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b404b,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.6,
    envMapIntensity: 1.25,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4b476,
    metalness: 0.95,
    roughness: 0.18,
    clearcoat: 0.85,
    envMapIntensity: 1.55,
  });

  const coreCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f1ea,
    metalness: 0.72,
    roughness: 0.08,
    clearcoat: 1.0,
    iridescence: 0.48,
    iridescenceIOR: 1.35,
    envMapIntensity: 1.9,
  });

  // 1. Machined concentric astrolabe rings with sculptural bevel thickness
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.068, 24, 140), platinumMat);
  outerRing.rotation.set(Math.PI * 0.41, 0.18, 0);
  root.add(outerRing);

  const brassRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.052, 24, 128), brassMat);
  brassRing.rotation.set(-Math.PI * 0.31, 0.46, 0);
  root.add(brassRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.042, 20, 112), darkTitaniumMat);
  innerRing.rotation.set(Math.PI * 0.14, -0.52, 0);
  root.add(innerRing);

  // Equatorial measurement platter with 72 engraved phase graduations
  const dialRing = new THREE.Mesh(new THREE.TorusGeometry(3.62, 0.022, 16, 128), darkTitaniumMat);
  dialRing.rotation.x = Math.PI / 2;
  dialRing.position.y = -0.62;
  root.add(dialRing);

  const tickPos = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = 3.68;
    const r1 = i % 6 === 0 ? 4.02 : 3.84;
    tickPos.push(Math.cos(a) * r0, -0.62, Math.sin(a) * r0, Math.cos(a) * r1, -0.62, Math.sin(a) * r1);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPos, 3));
  const ticks = new THREE.LineSegments(
    tickGeo,
    new THREE.LineBasicMaterial({ color: 0xd4b476, transparent: true, opacity: 0.48 })
  );
  root.add(ticks);

  // 2. Sculpted central faceted octahedral prism core + suspended inner lattice
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 0.52;
  root.add(coreGroup);

  const outerCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.96, 0), coreCrystalMat);
  coreGroup.add(outerCrystal);

  const crystalEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.06, 0)),
    new THREE.LineBasicMaterial({ color: 0xd4b476, transparent: true, opacity: 0.78 })
  );
  coreGroup.add(crystalEdges);

  // 3. 36 Sculptural cylindrical QFT harmonic needles arranged in an optical amphitheater arc
  const BAR_COUNT = 36;
  const bars = [];
  const needleGeo = new THREE.CylinderGeometry(0.024, 0.044, 1, 10);
  needleGeo.translate(0, 0.5, 0);

  for (let i = 0; i < BAR_COUNT; i++) {
    const mat = platinumMat.clone();
    const mesh = new THREE.Mesh(needleGeo, mat);
    const angle = ((i / BAR_COUNT) * Math.PI * 2) - Math.PI / 2;
    const radius = 2.02;
    mesh.position.set(Math.cos(angle) * radius, -0.68, Math.sin(angle) * radius);
    root.add(mesh);
    bars.push({ mesh, mat, idx: i });
  }

  // 4. Dual 3D Quantum Phase-Interference Orbital Filaments
  function makeHarmonicFilament(radius, amp, freq, colorHex, opacity) {
    const pts = [];
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      const y = Math.sin(a * freq) * amp;
      const r = radius + Math.cos(a * freq) * (amp * 0.25);
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const geo = new THREE.TubeGeometry(curve, 160, 0.015, 8, true);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity });
    const mesh = new THREE.Mesh(geo, mat);
    root.add(mesh);
    return mesh;
  }
  const filamentA = makeHarmonicFilament(2.68, 0.48, 6, 0xd4b476, 0.56);
  const filamentB = makeHarmonicFilament(3.18, 0.36, 4, 0xf2f0eb, 0.34);

  // Expanding Quantum Fourier Shockwave Ring (triggers on click, AI query, scan, or language switch)
  const shockMat = new THREE.MeshBasicMaterial({ color: 0xe6cb94, transparent: true, opacity: 0 });
  const shockRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.028, 12, 96), shockMat);
  shockRing.rotation.x = Math.PI / 2;
  shockRing.position.y = -0.35;
  root.add(shockRing);

  // 5. Fine suspended dust / photon register motes orbiting the assembly
  const P_COUNT = 96;
  const pArr = new Float32Array(P_COUNT * 3);
  for (let i = 0; i < P_COUNT; i++) {
    const rad = 2.1 + Math.random() * 1.85;
    const th = Math.random() * Math.PI * 2;
    const ph = (Math.random() - 0.5) * Math.PI * 0.72;
    pArr[i * 3] = Math.cos(th) * Math.cos(ph) * rad;
    pArr[i * 3 + 1] = Math.sin(ph) * rad * 0.58;
    pArr[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * rad;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
  const pMat = new THREE.PointsMaterial({ color: 0xf2f0eb, size: 0.045, transparent: true, opacity: 0.55 });
  const starField = new THREE.Points(pGeo, pMat);
  root.add(starField);

  let mode = 'exposed';
  let periodR = 6;
  let blend = 0;
  let targetBlend = 0;
  let paused = reduced;
  let visible = true;
  let rafId = 0;
  let t = 0;
  let ptrX = 0;
  let ptrY = 0;
  let ptrProx = 0;
  let ptrAngle = 0;
  let driftX = 0;
  let driftY = 0;
  let driftProx = 0;
  let shock = 0;
  let scrollTilt = 0;

  window.addEventListener('scroll', () => {
    scrollTilt = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
  }, { passive: true });

  canvas.addEventListener('click', () => {
    shock = 1.0;
    if (reduced || paused) updateGeometry(t);
  });

  function resize() {
    const w = Math.max(240, canvas.clientWidth || 500);
    const h = Math.max(240, canvas.clientHeight || 500);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  const pointerTarget = canvas.closest('#abstract') || canvas;
  const finePtr = window.matchMedia('(any-pointer: fine)').matches;
  const sens = (v) => Math.sign(v) * Math.pow(Math.min(1, Math.abs(v)), 0.80);
  if (finePtr) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || reduced || paused || !visible || window.innerWidth <= 900) {
        ptrX = 0;
        ptrY = 0;
        ptrProx = 0;
        return;
      }
      const r = pointerTarget.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) {
        ptrX = 0;
        ptrY = 0;
        ptrProx = 0;
        return;
      }
      const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      ptrX = sens(nx);
      ptrY = sens(ny);

      const cr = canvas.getBoundingClientRect();
      const cx = cr.left + cr.width * 0.5;
      const cy = cr.top + cr.height * 0.5;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      ptrProx = Math.max(0, 1 - dist / Math.max(1, cr.width * 0.65));
      ptrAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      ptrX = 0;
      ptrY = 0;
      ptrProx = 0;
    });
  }

  function updateGeometry(timeSec) {
    blend += (targetBlend - blend) * (reduced ? 1 : 0.06);
    const isRet = blend > 0.52;

    // Brass collar shifts calmly toward sage-platinum when WOTS period collapse locks
    brassMat.color.setHex(isRet ? 0x87bfa8 : 0xd4b476);
    crystalEdges.material.color.setHex(isRet ? 0x67c99f : 0xd4b476);
    brassRim.color.setHex(isRet ? 0x67c99f : 0xd8b97c);

    // Smooth harmonic shockwave decay
    if (shock > 0.002) {
      shock = Math.max(0, shock - 0.022);
      const s = 1 + (1 - shock) * 2.85;
      shockRing.scale.setScalar(s);
      shockMat.opacity = shock * 0.82;
      shockMat.color.setHex(isRet ? 0x67c99f : 0xe6cb94);
    } else {
      shockMat.opacity = 0;
    }

    driftX += (ptrX - driftX) * 0.11;
    driftY += (ptrY - driftY) * 0.11;
    driftProx += (ptrProx - driftProx) * 0.10;

    // Cursor-coupled studio lighting sweeps specular highlights across brass & platinum bevels
    keyLight.position.set(5 + driftX * 3.8, 8 - driftY * 2.8, 7.2);
    brassRim.position.set(-4.5 + driftX * 7.8, 2.2 - driftY * 5.2, 5.4);
    coolFill.position.set(4.5 - driftX * 5.8, -2.0 + driftY * 4.2, 4.8);

    const speed = (1 - blend * 0.65) + shock * 0.9;
    outerRing.rotation.z = timeSec * 0.14 * speed + driftX * 0.18;
    outerRing.position.x = driftX * 0.48;
    outerRing.position.y = -driftY * 0.34;

    brassRing.rotation.y = 0.46 + timeSec * 0.2 * speed - driftX * 0.28;
    brassRing.rotation.x = -Math.PI * 0.31 + Math.sin(timeSec * 0.32) * 0.1 + driftY * 0.18;
    brassRing.position.x = driftX * 0.74;
    brassRing.position.y = -driftY * 0.50;

    innerRing.rotation.z = -timeSec * 0.17 * speed - driftX * 0.24;
    innerRing.position.x = driftX * 0.96;
    innerRing.position.y = -driftY * 0.66;

    filamentA.rotation.y = timeSec * 0.28;
    filamentA.rotation.z = Math.sin(timeSec * 0.25) * 0.18;
    filamentA.position.x = driftX * 0.36;
    filamentA.position.y = -driftY * 0.20;
    filamentA.material.color.setHex(isRet ? 0x67c99f : 0xd4b476);
    filamentB.rotation.y = -timeSec * 0.19;
    filamentB.rotation.x = Math.cos(timeSec * 0.22) * 0.22;
    filamentB.position.x = -driftX * 0.28;
    filamentB.position.y = driftY * 0.16;
    ticks.rotation.y = timeSec * 0.045 * speed;
    ticks.position.x = driftX * 0.28;
    ticks.position.z = driftY * 0.22;
    starField.rotation.y = -timeSec * 0.05;

    const coreScale = 0.94 + blend * 0.24 + shock * 0.16 + driftProx * 0.08;
    coreGroup.scale.setScalar(coreScale);
    coreGroup.rotation.y = timeSec * 0.38 + shock * 1.4 + driftX * 0.45;
    coreGroup.rotation.x = Math.sin(timeSec * 0.3) * 0.22 + driftY * 0.25;
    coreGroup.position.x = driftX * 0.52;
    coreGroup.position.y = 0.48 + Math.sin(timeSec * 1.05) * 0.1 - driftY * 0.38;

    // 36 harmonic needles spike sharply at k * 36 / r in ECDSA mode, flatten to uniform hash floor in WOTS mode
    // When pointer nears the astrolabe, needles along the pointer azimuth resonate visibly
    for (let i = 0; i < BAR_COUNT; i++) {
      const b = bars[i];
      const needleAngle = ((i / BAR_COUNT) * Math.PI * 2) - Math.PI / 2;
      const angleDiff = Math.atan2(Math.sin(needleAngle - ptrAngle), Math.cos(needleAngle - ptrAngle));
      const ptrResonance = driftProx > 0.15 ? Math.exp(-angleDiff * angleDiff * 4.5) * driftProx * 0.65 : 0;
      const phase = (((i / BAR_COUNT) * periodR) + timeSec * 0.06) % 1;
      const dist = Math.min(phase, 1 - phase);
      const qftSpike = Math.exp(-dist * dist * 58) * (1.85 + 0.16 * Math.sin(timeSec * 2.1 + i));
      const flatHash = 0.24 + 0.08 * Math.abs(Math.sin(i * 17.3 + 0.5));
      const waveBoost = shock * 0.72 * Math.sin((i / BAR_COUNT) * Math.PI * 4 + timeSec * 8);
      const h = Math.max(0.14, qftSpike * (1 - blend) + flatHash * blend + Math.abs(waveBoost) + ptrResonance);
      b.mesh.scale.y = h;
      b.mat.color.setHex(isRet ? 0x9acdb8 : (qftSpike > 0.8 || shock > 0.35 || ptrResonance > 0.22) ? 0xf6e6c2 : 0xd4d8e0);
    }

    root.rotation.y += (ptrX * 0.78 - root.rotation.y) * 0.11;
    root.rotation.x += ((ptrY * 0.46 + scrollTilt * 0.32) - root.rotation.x) * 0.11;
    renderer.render(scene, camera);
  }

  let lastTs = performance.now();
  function frame(now) {
    rafId = 0;
    if (paused || !visible || document.hidden) return;
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    t += dt;
    updateGeometry(t);
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (paused || !visible || document.hidden || rafId) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !paused) start();
    else if (!visible && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }, { threshold: 0.05 }).observe(canvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    else if (!document.hidden && !paused && visible) start();
  });

  updateGeometry(0.9);
  if (!paused) start();

  return {
    setMode(next) {
      mode = next === 'retired' ? 'retired' : 'exposed';
      targetBlend = mode === 'retired' ? 1 : 0;
      shock = 0.85;
      if (reduced || paused) updateGeometry(t);
    },
    setPeriod(r) {
      periodR = Math.max(2, Math.min(16, Number(r) || 6));
      shock = 0.7;
      if (reduced || paused) updateGeometry(t);
    },
    pulseShockwave(strength = 1.0) {
      shock = Math.max(shock, Math.min(1.2, strength));
      if (reduced || paused) updateGeometry(t);
    },
    togglePause() {
      paused = !paused;
      if (paused && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      else if (!paused) start();
      return paused;
    },
    isPaused: () => paused,
    getMode: () => mode,
    getPeriod: () => periodR,
  };
}
