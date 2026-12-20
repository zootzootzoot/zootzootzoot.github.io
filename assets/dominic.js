// Dominic Domino: a small live 3D teaser.
// A chain of dominoes, each 1.5x the last, topples in order while the camera
// pulls back in log space (one unbroken zoom). The Moon waits on the horizon
// and grows as the chain climbs toward it.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export function mountDominic(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: still });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  let skyTex;

  // sky: deep violet overhead, warm villain-pink at the horizon
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#0b0620'); gr.addColorStop(0.1, '#170b38'); gr.addColorStop(0.205, '#3a1c66'); gr.addColorStop(1, '#3a1c66');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    skyTex = new THREE.CanvasTexture(c); skyTex.colorSpace = THREE.SRGBColorSpace;
  }
  const FOG = new THREE.Color('#3a1c66');
  scene.fog = new THREE.Fog(FOG, 10, 100);

  const camera = new THREE.PerspectiveCamera(34, 16 / 10, 0.01, 100000);
  // Sky, Moon and stars are a background pass, always behind the chain
  const bgScene = new THREE.Scene();
  bgScene.background = skyTex;
  const bgCam = new THREE.PerspectiveCamera(34, 16 / 10, 0.1, 1000);
  renderer.autoClear = false;
  function render() {
    renderer.clear();
    bgCam.fov = camera.fov; bgCam.aspect = camera.aspect; bgCam.updateProjectionMatrix();
    renderer.render(bgScene, bgCam);
    renderer.clearDepth();
    renderer.render(scene, camera);
  }

  // ---- light
  scene.add(new THREE.HemisphereLight('#c9b8ff', '#2a1340', 1.0));
  const key = new THREE.DirectionalLight('#fff0d4', 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff7ad9', 1.1);
  scene.add(rim);

  // ---- ground with a faint grid so scale reads as you zoom
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200000, 200000),
    new THREE.MeshStandardMaterial({ color: '#33205f', roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- domino materials
  function faceTexture(a, b) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#f7f0e1'; g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#251645';
    g.fillRect(30, 251, 196, 10);
    const P = {
      1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]],
      4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]],
      6: [[.28, .2], [.72, .2], [.28, .5], [.72, .5], [.28, .8], [.72, .8]]
    };
    const draw = (n, y0) => P[n].forEach(([x, y]) => { g.beginPath(); g.arc(x * 256, y0 + y * 240, 19, 0, 7); g.fill(); });
    draw(a, 6); draw(b, 266);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const ivory = new THREE.MeshStandardMaterial({ color: '#efe5cf', roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc63d', roughness: 0.3, metalness: 0.25 });

  // ---- the chain: each domino 1.5x the one before
  const N = 15, RATIO = 1.5;
  const doms = [];
  let x = 0;
  for (let i = 0; i < N; i++) {
    const h = Math.pow(RATIO, i), w = h * 0.5, d = h * 0.17;
    const geo = new THREE.BoxGeometry(d, h, w);           // x: thickness, y: height, z: width
    geo.translate(-d / 2, h / 2, 0);                       // pivot on the front-bottom edge
    const stepUp = i % 4 === 3;                            // villain-made Step-Up dominoes
    const face = stepUp ? gold : new THREE.MeshStandardMaterial({ map: faceTexture(1 + (i * 5) % 6, 1 + (i * 3 + 2) % 6), roughness: 0.35 });
    const side = stepUp ? gold : ivory;
    const m = new THREE.Mesh(geo, [face, face, side, side, side, side]); // pips on the broad faces (±x)
    m.castShadow = m.receiveShadow = true;
    const pivot = new THREE.Group();
    pivot.add(m);
    pivot.position.set(x + d, 0, Math.sin(i * 0.8) * h * 0.18);
    pivot.rotation.y = Math.sin(i * 0.8 + 0.7) * 0.1;
    scene.add(pivot);
    const gap = h * 0.6;
    doms.push({ pivot, h, d, gap, start: Infinity, angle: 0 });
    x += d + gap;
  }

  // ---- the Moon: a backdrop in camera space that grows as the chain climbs
  function moonTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    const glow = g.createRadialGradient(256, 256, 120, 256, 256, 256);
    glow.addColorStop(0, 'rgba(255,226,160,.55)'); glow.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 512, 512);
    const body = g.createRadialGradient(220, 200, 20, 256, 256, 150);
    body.addColorStop(0, '#fff8df'); body.addColorStop(1, '#ead9a6');
    g.fillStyle = body; g.beginPath(); g.arc(256, 256, 150, 0, 7); g.fill();
    g.fillStyle = 'rgba(190,165,110,.45)';
    [[210, 200, 28], [300, 290, 36], [290, 190, 16], [215, 315, 14], [330, 240, 11]].forEach(([cx, cy, r]) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const moon = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: moonTexture(), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })
  );
  moon.renderOrder = -1;
  bgScene.add(moon);
  function placeMoon(p) { // p: 0 at the first domino, 1 when the chain is done
    const D = 50, halfH = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfW = halfH * camera.aspect;
    const size = halfH * (0.28 + 0.9 * p * p);
    moon.position.set(halfW * (0.18 - 0.1 * p), halfH * (0.7 + 0.12 * p) + size * 0.25, -D);
    moon.scale.set(size, size, 1);
  }

  // ---- stars (camera space too, so they never zoom)
  {
    const geo = new THREE.BufferGeometry(), sp = [];
    for (let i = 0; i < 260; i++) sp.push((Math.random() - 0.5) * 70, Math.random() * 18 + 3, -60);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false }));
    stars.renderOrder = -2;
    bgScene.add(stars);
  }

  // ---- simulation: deterministic, no physics engine
  const REST = THREE.MathUtils.degToRad(80);
  let last = null, front = 0, finished = null, started = false;
  function reset(now) {
    doms.forEach(o => { o.angle = 0; o.start = Infinity; o.pivot.rotation.z = 0; });
    doms[0].start = now + 0.7;
    front = 0; finished = null;
  }
  function step(now) {
    for (let i = 0; i < N; i++) {
      const o = doms[i];
      if (now < o.start) continue;
      const T = 0.36 * Math.sqrt(o.h) + 0.1;             // bigger things fall slower
      const k = Math.min(1, (now - o.start) / T);
      o.angle = REST * k * k;                             // gravity-ish ease-in
      o.pivot.rotation.z = -o.angle;
      if (i + 1 < N) {
        const hit = Math.asin(Math.min(1, o.gap / o.h));
        if (o.angle >= hit && doms[i + 1].start === Infinity) { doms[i + 1].start = now; front = i + 1; }
      } else if (k >= 1 && finished === null) finished = now;
    }
  }

  // ---- camera: follow the falling front in log space, near-isometric angle
  const look = new THREE.Vector3();
  let logS = Math.log(doms[0].h);
  function placeCamera(dt, now, snap = false) {
    let target = Math.log(doms[front].h * 1.3);
    const f = doms[front].pivot.position;
    let fx = f.x + doms[front].h * 0.2;
    let endK = 0;
    if (finished !== null) {
      endK = Math.min(1, (now - finished) / 2.5); endK = endK * endK * (3 - 2 * endK);
      target += endK * 1.1;
      fx -= endK * doms[N - 1].h * 1.2;
    }
    logS = snap ? target : logS + (target - logS) * Math.min(1, dt * 2.0);
    const s = Math.exp(logS);
    const want = new THREE.Vector3(fx, s * 0.4, 0);
    if (snap) look.copy(want); else look.lerp(want, Math.min(1, dt * 2.6));
    camera.position.set(look.x - s * 2.9, look.y + s * 1.0, look.z + s * 4.6);
    camera.lookAt(look);
    camera.near = s * 0.02; camera.far = s * 400; camera.updateProjectionMatrix();
    scene.fog.near = s * 5; scene.fog.far = s * 55;
    key.position.set(look.x - s * 3, look.y + s * 7, look.z + s * 4);
    key.target.position.copy(look);
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -s * 5; sc.right = sc.top = s * 5; sc.near = s * 0.5; sc.far = s * 25;
    sc.updateProjectionMatrix();
    rim.position.set(look.x + s * 6, look.y + s * 2, look.z - s * 5);
    const p = (Math.log(doms[front].h) / Math.log(doms[N - 1].h)) * 0.85 + endK * 0.15;
    placeMoon(p);
  }

  function resize() {
    const w = canvas.clientWidth || 640, h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(canvas);

  if (still) {
    reset(0);
    let tt = 0;
    while (front < 9 && tt < 30) { tt += 1 / 60; step(tt); }
    for (let k = 0; k < 20; k++) { tt += 1 / 60; step(tt); }
    placeCamera(0, tt, true);
    render();
    return { stop() {} };
  }

  let running = false, raf = 0;
  function frame(ms) {
    const now = ms / 1000;
    if (!started) { started = true; reset(now); last = now; placeCamera(0, now, true); }
    const dt = Math.min(0.05, now - last); last = now;
    step(now);
    placeCamera(dt, now);
    if (finished !== null && now - finished > 4.5) reset(now);
    render();
    if (running) raf = requestAnimationFrame(frame);
  }
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; last = performance.now() / 1000; raf = requestAnimationFrame(frame); }
    else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  });
  io.observe(canvas);
  return { stop() { running = false; cancelAnimationFrame(raf); io.disconnect(); } };
}
